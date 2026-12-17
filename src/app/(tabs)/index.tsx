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
import { useDb, useDraft, usePremium, useSettings } from '../../state/AppContext';
import { AppText, Button, Card, openPaywall } from '../../ui/components';
import { spacing } from '../../ui/theme';
import { Screen } from '../../ui/components/Screen';

export default function CalculatorScreen() {
  const db = useDb();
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
          <Button label="New" variant="ghost" icon="add" compact onPress={confirmReset} />
        </View>
      ),
    });
  });

  function confirmReset() {
    Alert.alert('Start a new calculation?', 'Unsaved changes will be cleared.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: resetDraft },
    ]);
  }

  async function onSave() {
    if (hasErrors) {
      Alert.alert('Check the highlighted fields', 'Fix the values marked in red before saving.');
      return;
    }
    setSaving(true);
    try {
      const out = await saveProduct(db, draft, {
        existingId: sourceId,
        isPremium,
        logHistory: settings.historyEnabled,
      });
      if (!out.ok) {
        Alert.alert(
          'Saved product limit reached',
          `The free version keeps up to ${FREE_LIMITS.savedProducts} products. Upgrade to save unlimited products.`,
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'See Premium', onPress: () => openPaywall('unlimitedProducts') },
          ],
        );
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
      Alert.alert(out.created ? 'Product saved' : 'Product updated', out.product.name, [
        { text: 'OK' },
        { text: 'View products', onPress: () => router.navigate('/products') },
      ]);
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  }

  async function onLog() {
    if (hasErrors) return;
    try {
      await addHistory(db, draft, { productId: sourceId, limit: historyLimit(isPremium) });
      void Haptics.selectionAsync();
      Alert.alert('Added to history');
    } catch (e) {
      Alert.alert('Could not add to history', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  return (
    <Screen
      footer={
        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button label="Log" variant="secondary" icon="time-outline" onPress={onLog} disabled={hasErrors || !settings.historyEnabled} accessibilityHint="Adds this calculation to history" />
          </View>
          <View style={styles.flex2}>
            <Button
              label={sourceId ? 'Update product' : 'Save product'}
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
          Editing saved product “{draft.name}”
        </AppText>
      ) : null}
      <SummaryTiles result={result} currency={draft.currency} style={settings.numberStyle} />
      {hasErrors ? (
        <Card>
          <AppText tone="negative">Some values need attention. Results update as soon as they are valid.</AppText>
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
