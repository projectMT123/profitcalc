import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { BackupError, backupFileName, createBackup, parseBackup, restoreBackup } from '../../data/backup';
import { CURRENCIES, getCurrency } from '../../domain/currency';
import { tryDecimal } from '../../domain/calc/decimal';
import { pickJsonFile, shareJson } from '../../features/export/share';
import { useDb, useDraft, usePremium, useSettings } from '../../state/AppContext';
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

const currencyOptions = CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} · ${c.symbol}`, description: c.name }));

export default function SettingsScreen() {
  const db = useDb();
  const { settings, update, reload } = useSettings();
  const premium = usePremium();
  const { resetDraft } = useDraft();
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [vat, setVat] = useState(settings.defaultVatPercent);
  const [busy, setBusy] = useState<'backup' | 'restore' | null>(null);

  const vatDecimal = tryDecimal(vat);
  const vatError = vat.trim() !== '' && (!vatDecimal || vatDecimal.gt(100)) ? 'Enter a rate between 0 and 100' : undefined;

  async function backup() {
    setBusy('backup');
    try {
      const data = await createBackup(db);
      await shareJson(JSON.stringify(data, null, 2), backupFileName());
    } catch (e) {
      Alert.alert('Backup failed', e instanceof Error ? e.message : 'Unknown error');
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
      const summary = `${parsed.products.length} products and ${parsed.history.length} history entries from ${new Date(parsed.exportedAt).toLocaleString()}.`;
      Alert.alert('Restore backup?', summary, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Merge with current data', onPress: () => void runRestore(parsed, 'merge') },
        { text: 'Replace current data', style: 'destructive', onPress: () => void runRestore(parsed, 'replace') },
      ]);
    } catch (e) {
      Alert.alert('Restore failed', e instanceof BackupError || e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setBusy(null);
    }
  }

  async function runRestore(parsed: ReturnType<typeof parseBackup>, mode: 'merge' | 'replace') {
    try {
      const result = await restoreBackup(db, parsed, mode);
      await reload();
      resetDraft();
      Alert.alert('Restore complete', `${result.products} products and ${result.history} history entries restored.`);
    } catch (e) {
      Alert.alert('Restore failed', `Your existing data was not changed. ${e instanceof Error ? e.message : ''}`);
    }
  }

  async function restorePurchases() {
    const owned = await premium.restore();
    Alert.alert(owned ? 'Premium restored' : 'No purchase found', owned ? 'Thanks for supporting ProfitCalc!' : 'No Premium purchase was found for this store account.');
  }

  const currency = getCurrency(settings.defaultCurrency);
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen>
      <Card title="Premium" tone={premium.isPremium ? 'primary' : 'premium'}>
        <AppText>
          {premium.isPremium
            ? 'Premium is active. Thank you!'
            : premium.status === 'pending'
              ? 'Your purchase is pending approval.'
              : 'You are using the free version.'}
        </AppText>
        {!premium.isPremium ? <Button label="Unlock Premium" variant="premium" icon="diamond-outline" onPress={() => openPaywall()} /> : null}
        <Button label="Restore purchases" variant="secondary" onPress={restorePurchases} loading={premium.busy} />
      </Card>

      <Card title="Appearance">
        <Segmented
          label="Theme"
          value={settings.themeMode}
          onChange={(v) => void update({ themeMode: v })}
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
        <Segmented
          label="Number format"
          value={settings.numberStyle}
          onChange={(v) => void update({ numberStyle: v })}
          options={[
            { value: 'comma', label: '1.234,56' },
            { value: 'dot', label: '1,234.56' },
          ]}
        />
      </Card>

      <Card title="Defaults for new calculations">
        <ListRow
          title="Currency"
          subtitle={`${currency.code} · ${currency.name}`}
          icon="cash-outline"
          onPress={() => setCurrencyOpen(true)}
        />
        <NumberField
          label="VAT rate"
          value={vat}
          onChangeText={setVat}
          suffix="%"
          error={vatError}
          hint="North Macedonia standard rate is 18%."
        />
        {vat !== settings.defaultVatPercent && !vatError ? (
          <Button label="Save VAT rate" compact onPress={() => void update({ defaultVatPercent: vat })} />
        ) : null}
        <SwitchRow
          label="Prices include VAT"
          value={settings.priceIncludesVat}
          onChange={(v) => void update({ priceIncludesVat: v })}
        />
        <Segmented
          label="Percentage fees charged on"
          value={settings.feeBase}
          onChange={(v) => void update({ feeBase: v })}
          options={[
            { value: 'gross', label: 'Incl. VAT' },
            { value: 'net', label: 'Excl. VAT' },
          ]}
        />
        <Segmented
          label="ROAS revenue"
          value={settings.roasBasis}
          onChange={(v) => void update({ roasBasis: v })}
          options={[
            { value: 'gross', label: 'Incl. VAT' },
            { value: 'net', label: 'Excl. VAT' },
          ]}
        />
      </Card>

      <Card title="Data">
        <SwitchRow
          label="Save calculations to history"
          description="Adds an entry each time you save a product."
          value={settings.historyEnabled}
          onChange={(v) => void update({ historyEnabled: v })}
        />
        <Divider />
        <AppText variant="caption" tone="muted">
          Everything is stored only on this device. Back up to a file you keep in iCloud Drive, Google Drive or email.
        </AppText>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Button label="Back up" icon="cloud-upload-outline" variant="secondary" onPress={backup} loading={busy === 'backup'} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Restore" icon="cloud-download-outline" variant="secondary" onPress={restore} loading={busy === 'restore'} />
          </View>
        </View>
      </Card>

      <Card title="About">
        <ListRow title="Privacy policy" icon="shield-checkmark-outline" onPress={() => router.push('/privacy')} />
        <Divider />
        <ListRow title="Show introduction again" icon="sparkles-outline" onPress={() => void update({ onboardingCompleted: false })} />
        <AppText variant="caption" tone="muted" align="center">
          ProfitCalc {version}
        </AppText>
      </Card>

      <OptionSheet
        visible={currencyOpen}
        title="Default currency"
        options={currencyOptions}
        selected={settings.defaultCurrency}
        onSelect={(code) => void update({ defaultCurrency: code })}
        onClose={() => setCurrencyOpen(false)}
      />
    </Screen>
  );
}
