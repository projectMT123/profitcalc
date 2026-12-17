import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { clearHistory, deleteHistoryEntry, listHistory, type HistoryEntry } from '../../data/historyRepo';
import { toDecimal } from '../../domain/calc/decimal';
import { formatMoney, formatPercent } from '../../domain/currency';
import { shareCsv, sharePdf } from '../../features/export/share';
import { FREE_LIMITS } from '../../features/premium/config';
import { useAppTheme, useDb, useDraft, usePremium, useSettings, useT } from '../../state/AppContext';
import { AppText, Button, Card, EmptyState, openPaywall } from '../../ui/components';
import { spacing } from '../../ui/theme';

export default function HistoryScreen() {
  const db = useDb();
  const t = useT();
  const H = t.history;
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
      Alert.alert(H.loadFailed, e instanceof Error ? e.message : t.common.unknownError);
    } finally {
      setLoading(false);
    }
  }, [db, isPremium, H, t]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  function open(e: HistoryEntry) {
    Alert.alert(e.fields.name || t.common.calculation, new Date(e.createdAt).toLocaleString(t.locale), [
      {
        text: t.products.openInCalculator,
        onPress: () => {
          loadDraft(e.fields, null);
          router.navigate('/');
        },
      },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: async () => {
          await deleteHistoryEntry(db, e.id);
          await reload();
        },
      },
      { text: t.common.cancel, style: 'cancel' },
    ]);
  }

  function confirmClear() {
    Alert.alert(H.clearTitle, H.clearBody, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.clear,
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
      if (kind === 'csv') await shareCsv(items, settings.numberStyle, 'profitcalc-history', true, t);
      else await sharePdf(items, settings.numberStyle, H.pdfTitle, t);
    } catch (e) {
      Alert.alert(t.products.exportFailed, e instanceof Error ? e.message : t.common.unknownError);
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
                {H.disabled}
              </AppText>
            ) : null}
            {!isPremium ? (
              <AppText variant="caption" tone="muted">
                {H.freeKeeps(FREE_LIMITS.historyEntries)}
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
                <Button label={t.common.clear} icon="trash-outline" variant="danger" compact onPress={confirmClear} />
              </View>
            </View>
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        loading ? undefined : (
          <EmptyState
            icon="time-outline"
            title={H.empty}
            body={H.emptyBody}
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
            accessibilityLabel={H.cardLabel(item.fields.name || t.common.calculation, profitText)}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          >
            <Card style={styles.card}>
              <View style={styles.cardRow}>
                <View style={styles.flex}>
                  <AppText variant="heading" numberOfLines={1}>
                    {item.fields.name || t.common.calculation}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {new Date(item.createdAt).toLocaleString(t.locale)}
                  </AppText>
                </View>
                <View style={styles.right}>
                  <AppText variant="heading" tone={profit.isNegative() ? 'negative' : 'positive'}>
                    {profitText}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {formatPercent(margin, settings.numberStyle)} {t.products.marginSuffix}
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
