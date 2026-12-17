import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { BackupError, backupFileName, createBackup, parseBackup, restoreBackup } from '../../data/backup';
import { tryDecimal } from '../../domain/calc/decimal';
import { CURRENCIES, getCurrency } from '../../domain/currency';
import { pickJsonFile, shareJson } from '../../features/export/share';
import { currencyName, LANGUAGES, type LanguageSetting, type Strings } from '../../i18n';
import { useDb, useDraft, usePremium, useSettings, useT } from '../../state/AppContext';
import {
  AppText,
  Button,
  Card,
  Divider,
  ListRow,
  NumberField,
  OptionSheet,
  Screen,
  Segmented,
  SwitchRow,
  openPaywall,
} from '../../ui/components';
import { spacing } from '../../ui/theme';

function errorMessage(t: Strings, e: unknown): string {
  if (e instanceof BackupError) return t.backup[e.code];
  return e instanceof Error ? e.message : t.common.unknownError;
}

export default function SettingsScreen() {
  const db = useDb();
  const t = useT();
  const S = t.settings;
  const { settings, update, reload } = useSettings();
  const premium = usePremium();
  const { resetDraft } = useDraft();
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [vat, setVat] = useState(settings.defaultVatPercent);
  const [busy, setBusy] = useState<'backup' | 'restore' | null>(null);

  const vatDecimal = tryDecimal(vat);
  const vatError = vat.trim() !== '' && (!vatDecimal || vatDecimal.gt(100)) ? S.vatRange : undefined;

  const currencyOptions = CURRENCIES.map((c) => ({
    value: c.code,
    label: `${c.code} · ${c.symbol}`,
    description: currencyName(t, c.code, c.name),
  }));
  const languageOptions: { value: LanguageSetting; label: string }[] = [
    { value: 'system', label: S.languageSystem },
    { value: 'mk', label: LANGUAGES.mk.nativeName },
    { value: 'en', label: LANGUAGES.en.nativeName },
  ];
  const languageLabel = languageOptions.find((o) => o.value === settings.language)?.label ?? S.languageSystem;

  async function backup() {
    setBusy('backup');
    try {
      const data = await createBackup(db);
      await shareJson(JSON.stringify(data, null, 2), backupFileName(), t);
    } catch (e) {
      Alert.alert(S.backupFailed, errorMessage(t, e));
    } finally {
      setBusy(null);
    }
  }

  async function restore() {
    setBusy('restore');
    try {
      const json = await pickJsonFile();
      if (json === null) return;
      const parsed = parseBackup(json);
      const summary = S.restoreSummary(
        parsed.products.length,
        parsed.history.length,
        new Date(parsed.exportedAt).toLocaleString(t.locale),
      );
      Alert.alert(S.restoreTitle, summary, [
        { text: t.common.cancel, style: 'cancel' },
        { text: S.merge, onPress: () => void runRestore(parsed, 'merge') },
        { text: S.replace, style: 'destructive', onPress: () => void runRestore(parsed, 'replace') },
      ]);
    } catch (e) {
      Alert.alert(S.restoreFailed, errorMessage(t, e));
    } finally {
      setBusy(null);
    }
  }

  async function runRestore(parsed: ReturnType<typeof parseBackup>, mode: 'merge' | 'replace') {
    try {
      const result = await restoreBackup(db, parsed, mode);
      await reload();
      resetDraft();
      Alert.alert(S.restoreDone, S.restoreDoneBody(result.products, result.history));
    } catch (e) {
      Alert.alert(S.restoreFailed, `${S.restoreUnchanged} ${errorMessage(t, e)}`);
    }
  }

  async function restorePurchases() {
    const owned = await premium.restore();
    Alert.alert(owned ? S.restored : S.noPurchase, owned ? S.restoredBody : S.noPurchaseBody);
  }

  const currency = getCurrency(settings.defaultCurrency);
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen>
      <Card title={S.premium} tone={premium.isPremium ? 'primary' : 'premium'}>
        <AppText>
          {premium.isPremium ? S.premiumActive : premium.status === 'pending' ? S.premiumPending : S.premiumFree}
        </AppText>
        {!premium.isPremium ? (
          <Button label={S.unlock} variant="premium" icon="diamond-outline" onPress={() => openPaywall()} />
        ) : null}
        <Button label={S.restore} variant="secondary" onPress={restorePurchases} loading={premium.busy} />
      </Card>

      <Card title={S.appearance}>
        <ListRow title={S.language} subtitle={languageLabel} icon="language-outline" onPress={() => setLanguageOpen(true)} />
        <Segmented
          label={S.theme}
          value={settings.themeMode}
          onChange={(v) => void update({ themeMode: v })}
          options={[
            { value: 'system', label: S.system },
            { value: 'light', label: S.light },
            { value: 'dark', label: S.dark },
          ]}
        />
        <Segmented
          label={S.numberFormat}
          value={settings.numberStyle}
          onChange={(v) => void update({ numberStyle: v })}
          options={[
            { value: 'comma', label: '1.234,56' },
            { value: 'dot', label: '1,234.56' },
          ]}
        />
      </Card>

      <Card title={S.defaults}>
        <ListRow
          title={t.form.currency}
          subtitle={`${currency.code} · ${currencyName(t, currency.code, currency.name)}`}
          icon="cash-outline"
          onPress={() => setCurrencyOpen(true)}
        />
        <NumberField label={t.form.vatRate} value={vat} onChangeText={setVat} suffix="%" error={vatError} hint={S.vatHint} />
        {vat !== settings.defaultVatPercent && !vatError ? (
          <Button label={S.saveVat} compact onPress={() => void update({ defaultVatPercent: vat })} />
        ) : null}
        <SwitchRow label={S.pricesIncludeVat} value={settings.priceIncludesVat} onChange={(v) => void update({ priceIncludesVat: v })} />
        <Segmented
          label={S.feesOn}
          value={settings.feeBase}
          onChange={(v) => void update({ feeBase: v })}
          options={[
            { value: 'gross', label: S.inclVat },
            { value: 'net', label: S.exclVat },
          ]}
        />
        <Segmented
          label={S.roasRevenue}
          value={settings.roasBasis}
          onChange={(v) => void update({ roasBasis: v })}
          options={[
            { value: 'gross', label: S.inclVat },
            { value: 'net', label: S.exclVat },
          ]}
        />
      </Card>

      <Card title={S.data}>
        <SwitchRow
          label={S.historyToggle}
          description={S.historyToggleBody}
          value={settings.historyEnabled}
          onChange={(v) => void update({ historyEnabled: v })}
        />
        <Divider />
        <AppText variant="caption" tone="muted">
          {S.dataNote}
        </AppText>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Button label={S.backup} icon="cloud-upload-outline" variant="secondary" onPress={backup} loading={busy === 'backup'} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label={S.restoreData} icon="cloud-download-outline" variant="secondary" onPress={restore} loading={busy === 'restore'} />
          </View>
        </View>
      </Card>

      <Card title={S.about}>
        <ListRow title={S.privacy} icon="shield-checkmark-outline" onPress={() => router.push('/privacy')} />
        <Divider />
        <ListRow title={S.showIntro} icon="sparkles-outline" onPress={() => void update({ onboardingCompleted: false })} />
        <AppText variant="caption" tone="muted" align="center">
          ProfitCalc {version}
        </AppText>
      </Card>

      <OptionSheet
        visible={currencyOpen}
        title={S.defaultCurrency}
        options={currencyOptions}
        selected={settings.defaultCurrency}
        onSelect={(code) => void update({ defaultCurrency: code })}
        onClose={() => setCurrencyOpen(false)}
      />
      <OptionSheet
        visible={languageOpen}
        title={S.language}
        options={languageOptions}
        selected={settings.language}
        onSelect={(v) => void update({ language: v })}
        onClose={() => setLanguageOpen(false)}
      />
    </Screen>
  );
}
