import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { clearHistory, deleteHistoryEntry, listHistory, type HistoryEntry } from '../../data/historyRepo';
import { toDecimal } from '../../domain/calc/decimal';
import { formatMoney, formatPercent } from '../../domain/currency';
import { shareCsv, sharePdf } from '../../features/export/share';
import { FREE_LIMITS } from '../../features/premium/config';
import { useAppTheme, useDb, useDraft, usePremium, useSettings } from '../../state/AppContext';
import { AppText, Button, Card, EmptyState, openPaywall } from '../../ui/components';
import { spacing } from '../../ui/theme';

export default function HistoryScreen() {
  const db = useDb();
  const { colors } = useAppTheme();
  const { settings } = useSettings();
  const { isPremium } = usePremium();
  const { loadDraft } = useDraft();
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      setEntries(await listHistory(db, isPremium ? null : FREE_LIMITS.historyEntries));
    } catch (e) {
      Alert.alert('Could not load history', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [db, isPremium]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  function open(e: HistoryEntry) {
    Alert.alert(e.fields.name || 'Calculation', new Date(e.createdAt).toLocaleString(), [
      {
        text: 'Open in calculator',
        onPress: () => {
          loadDraft(e.fields, null);
          router.navigate('/');
        },
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteHistoryEntry(db, e.id);
          await reload();
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  function confirmClear() {
    Alert.alert('Clear all history?', 'Saved products are not affected. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          await clearHistory(db);
          await reload();
        },
      },
    ]);
  }

  async function exportHistory(kind: 'csv' | 'pdf') {
    if (!isPremium) {
      openPaywall('export');
      return;
    }
    try {
      const items = entries.map((e) => ({ fields: e.fields, date: e.createdAt }));
      if (kind === 'csv') await shareCsv(items, settings.numberStyle, 'profitcalc-history', true);
      else await sharePdf(items, settings.numberStyle, 'ProfitCalc history');
    } catch (e) {
      Alert.alert('Export failed', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      data={entries}
      keyExtractor={(e) => e.id}
      ListHeaderComponent={
        entries.length > 0 ? (
          <View style={styles.header}>
            {!settings.historyEnabled ? (
              <AppText variant="caption" tone="muted">
                Automatic history is turned off in Settings.
              </AppText>
            ) : null}
            {!isPremium ? (
              <AppText variant="caption" tone="muted">
                Free keeps your last {FREE_LIMITS.historyEntries} calculations.
              </AppText>
            ) : null}
            <View style={styles.row}>
              <View style={styles.flex}>
                <Button label="CSV" icon="document-text-outline" variant="secondary" compact onPress={() => exportHistory('csv')} />
              </View>
              <View style={styles.flex}>
                <Button label="PDF" icon="document-outline" variant="secondary" compact onPress={() => exportHistory('pdf')} />
              </View>
              <View style={styles.flex}>
                <Button label="Clear" icon="trash-outline" variant="danger" compact onPress={confirmClear} />
              </View>
            </View>
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        loading ? undefined : (
          <EmptyState
            icon="time-outline"
            title="No calculations yet"
            body="Saved products and calculations you log appear here."
          />
        )
      }
      renderItem={({ item }) => {
        const profit = toDecimal(item.profit);
        const margin = item.margin === null ? null : toDecimal(item.margin);
        const profitText = formatMoney(profit, item.fields.currency, { style: settings.numberStyle });
        return (
          <Pressable
            onPress={() => open(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.fields.name || 'Calculation'}, profit ${profitText}`}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          >
            <Card style={styles.card}>
              <View style={styles.cardRow}>
                <View style={styles.flex}>
                  <AppText variant="heading" numberOfLines={1}>
                    {item.fields.name || 'Calculation'}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {new Date(item.createdAt).toLocaleString()}
                  </AppText>
                </View>
                <View style={styles.right}>
                  <AppText variant="heading" tone={profit.isNegative() ? 'negative' : 'positive'}>
                    {profitText}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {formatPercent(margin, settings.numberStyle)} margin
                  </AppText>
                </View>
              </View>
            </Card>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  header: { gap: spacing.sm, marginBottom: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  card: { padding: spacing.md },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  right: { alignItems: 'flex-end' },
});
