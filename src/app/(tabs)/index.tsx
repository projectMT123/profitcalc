import * as Haptics from 'expo-haptics';
import { router, useNavigation } from 'expo-router';
import { useLayoutEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { addHistory } from '../../data/historyRepo';
import { ProductForm } from '../../features/calculator/ProductForm';
import { ResultsBreakdown, SummaryTiles } from '../../features/calculator/ResultsPanel';
import { useCalculation } from '../../features/calculator/useCalculation';
import { FREE_LIMITS } from '../../features/premium/config';
import { historyLimit, saveProduct } from '../../features/products/actions';
import { useDb, useDraft, usePremium, useSettings, useT } from '../../state/AppContext';
import { AppText, Button, Card, openPaywall } from '../../ui/components';
import { spacing } from '../../ui/theme';
import { Screen } from '../../ui/components/Screen';

export default function CalculatorScreen() {
  const db = useDb();
  const t = useT();
  const c = t.calculator;
  const navigation = useNavigation();
  const { settings } = useSettings();
  const { isPremium } = usePremium();
  const { draft, setDraft, sourceId, loadDraft, resetDraft } = useDraft();
  const { result, errors, hasErrors } = useCalculation(draft, settings.roasBasis);
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={{ marginRight: spacing.md }}>
          <Button label={c.new} variant="ghost" icon="add" compact onPress={confirmReset} />
        </View>
      ),
    });
  });

  function confirmReset() {
    Alert.alert(c.newTitle, c.newBody, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.common.clear, style: 'destructive', onPress: resetDraft },
    ]);
  }

  async function onSave() {
    if (hasErrors) {
      Alert.alert(c.checkFields, c.checkFieldsBody);
      return;
    }
    setSaving(true);
    try {
      const out = await saveProduct(db, draft, {
        existingId: sourceId,
        isPremium,
        logHistory: settings.historyEnabled,
        untitledName: t.common.untitledProduct,
      });
      if (!out.ok) {
        Alert.alert(c.limitTitle, c.limitBody(FREE_LIMITS.savedProducts), [
          { text: c.notNow, style: 'cancel' },
          { text: c.seePremium, onPress: () => openPaywall('unlimitedProducts') },
        ]);
        return;
      }
      loadDraft(
        {
          ...draft,
          name: out.product.name,
        },
        out.product.id,
      );
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(out.created ? c.saved : c.updated, out.product.name, [
        { text: t.common.ok },
        { text: c.viewProducts, onPress: () => router.navigate('/products') },
      ]);
    } catch (e) {
      Alert.alert(c.saveFailed, e instanceof Error ? e.message : t.common.unknownError);
    } finally {
      setSaving(false);
    }
  }

  async function onLog() {
    if (hasErrors) return;
    try {
      await addHistory(db, draft, { productId: sourceId, limit: historyLimit(isPremium) });
      void Haptics.selectionAsync();
      Alert.alert(c.addedToHistory);
    } catch (e) {
      Alert.alert(c.historyFailed, e instanceof Error ? e.message : t.common.unknownError);
    }
  }

  return (
    <Screen
      footer={
        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button label={c.log} variant="secondary" icon="time-outline" onPress={onLog} disabled={hasErrors || !settings.historyEnabled} accessibilityHint={c.logHint} />
          </View>
          <View style={styles.flex2}>
            <Button
              label={sourceId ? c.update : c.save}
              icon="bookmark-outline"
              onPress={onSave}
              loading={saving}
            />
          </View>
        </View>
      }
    >
      {sourceId ? (
        <AppText variant="caption" tone="muted">
          {c.editing(draft.name)}
        </AppText>
      ) : null}
      <SummaryTiles result={result} currency={draft.currency} style={settings.numberStyle} />
      {hasErrors ? (
        <Card>
          <AppText tone="negative">{c.invalidBanner}</AppText>
        </Card>
      ) : null}
      <ProductForm value={draft} onChange={setDraft} errors={errors} />
      {result ? (
        <ResultsBreakdown result={result} currency={draft.currency} style={settings.numberStyle} isPremium={isPremium} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  flex2: { flex: 2 },
});
