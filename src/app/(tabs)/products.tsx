import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { deleteProduct, duplicateProduct, listProducts } from '../../data/productsRepo';
import { calculate } from '../../domain/calc/profit';
import { formatMoney, formatPercent } from '../../domain/currency';
import { toCalcInput, type Product } from '../../domain/product';
import { shareCsv, sharePdf } from '../../features/export/share';
import { FREE_LIMITS } from '../../features/premium/config';
import { useAppTheme, useDb, useDraft, usePremium, useSettings, useT } from '../../state/AppContext';
import type { Strings } from '../../i18n';
import { AppText, Button, Card, EmptyState, openPaywall } from '../../ui/components';
import { radius, spacing } from '../../ui/theme';

export default function ProductsScreen() {
  const db = useDb();
  const t = useT();
  const P = t.products;
  const { colors } = useAppTheme();
  const { settings } = useSettings();
  const { isPremium } = usePremium();
  const { loadDraft } = useDraft();
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      setProducts(await listProducts(db, query));
    } catch (e) {
      Alert.alert(P.loadFailed, e instanceof Error ? e.message : t.common.unknownError);
    } finally {
      setLoading(false);
    }
  }, [db, query, P, t]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  function openActions(p: Product) {
    Alert.alert(p.name, undefined, [
      {
        text: P.openInCalculator,
        onPress: () => {
          const { id, createdAt: _c, updatedAt: _u, ...fields } = p;
          loadDraft(fields, id);
          router.navigate('/');
        },
      },
      { text: P.edit, onPress: () => router.push({ pathname: '/product/[id]', params: { id: p.id } }) },
      {
        text: P.duplicate,
        onPress: async () => {
          if (!isPremium && products.length >= FREE_LIMITS.savedProducts) {
            openPaywall('unlimitedProducts');
            return;
          }
          await duplicateProduct(db, p.id, Date.now(), P.copySuffix);
          await reload();
        },
      },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: () =>
          Alert.alert(P.deleteTitle(p.name), P.cannotUndo, [
            { text: t.common.cancel, style: 'cancel' },
            {
              text: t.common.delete,
              style: 'destructive',
              onPress: async () => {
                await deleteProduct(db, p.id);
                await reload();
              },
            },
          ]),
      },
      { text: t.common.cancel, style: 'cancel' },
    ]);
  }

  async function exportAll(kind: 'csv' | 'pdf') {
    if (!isPremium) {
      openPaywall('export');
      return;
    }
    try {
      const items = products.map((p) => ({ fields: p }));
      if (kind === 'csv') await shareCsv(items, settings.numberStyle, 'profitcalc-products', false, t);
      else await sharePdf(items, settings.numberStyle, P.pdfTitle, t);
    } catch (e) {
      Alert.alert(P.exportFailed, e instanceof Error ? e.message : t.common.unknownError);
    }
  }

  const header = (
    <View style={styles.header}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={P.search}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={P.searchLabel}
        style={[styles.search, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
        clearButtonMode="while-editing"
        autoCorrect={false}
      />
      {!isPremium ? (
        <AppText variant="caption" tone="muted">
          {P.freeUsed(products.length, FREE_LIMITS.savedProducts)}
        </AppText>
      ) : null}
      {products.length > 0 ? (
        <View style={styles.row}>
          <View style={styles.flex}>
            <Button label={P.exportCsv} variant="secondary" icon="document-text-outline" compact onPress={() => exportAll('csv')} />
          </View>
          <View style={styles.flex}>
            <Button label={P.exportPdf} variant="secondary" icon="document-outline" compact onPress={() => exportAll('pdf')} />
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      data={products}
      keyExtractor={(p) => p.id}
      ListHeaderComponent={header}
      ListEmptyComponent={
        loading ? undefined : (
          <EmptyState
            icon="cube-outline"
            title={query ? P.noMatches : P.empty}
            body={query ? P.noMatchesBody : P.emptyBody}
            action={query ? undefined : <Button label={P.openCalculator} onPress={() => router.navigate('/')} />}
          />
        )
      }
      renderItem={({ item }) => <ProductCard product={item} onPress={() => openActions(item)} style={settings.numberStyle} t={t} />}
    />
  );
}

function ProductCard({
  product,
  onPress,
  style,
  t,
}: {
  product: Product;
  onPress: () => void;
  style: 'dot' | 'comma';
  t: Strings;
}) {
  let profit = '—';
  let margin = '—';
  let negative = false;
  try {
    const r = calculate(toCalcInput(product));
    profit = formatMoney(r.profit, product.currency, { style });
    margin = formatPercent(r.margin, style);
    negative = r.profit.isNegative();
  } catch {
    // invalid stored values are shown as dashes
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t.products.cardLabel(product.name, profit, margin)}
      accessibilityHint={t.products.cardHint}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
    <Card style={styles.card}>
      <View style={styles.cardRow}>
        <View style={styles.flex}>
          <AppText variant="heading" numberOfLines={1}>
            {product.name}
          </AppText>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {[product.sku, product.currency, new Date(product.updatedAt).toLocaleDateString(t.locale)].filter(Boolean).join(' · ')}
          </AppText>
        </View>
        <View style={styles.right}>
          <AppText variant="heading" tone={negative ? 'negative' : 'positive'}>
            {profit}
          </AppText>
          <AppText variant="caption" tone="muted">
            {margin} {t.products.marginSuffix}
          </AppText>
        </View>
      </View>
    </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  header: { gap: spacing.md, marginBottom: spacing.sm },
  search: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: 46, fontSize: 16 },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  card: { padding: spacing.md },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  right: { alignItems: 'flex-end' },
});
