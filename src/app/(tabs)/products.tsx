import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { deleteProduct, duplicateProduct, listProducts } from '../../data/productsRepo';
import { calculate } from '../../domain/calc/profit';
import { formatMoney, formatPercent } from '../../domain/currency';
import { toCalcInput, type Product } from '../../domain/product';
import { shareCsv, sharePdf } from '../../features/export/share';
import { FREE_LIMITS } from '../../features/premium/config';
import { useAppTheme, useDb, useDraft, usePremium, useSettings } from '../../state/AppContext';
import { AppText, Button, Card, EmptyState, openPaywall } from '../../ui/components';
import { radius, spacing } from '../../ui/theme';

export default function ProductsScreen() {
  const db = useDb();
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
      Alert.alert('Could not load products', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [db, query]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  function openActions(p: Product) {
    Alert.alert(p.name, undefined, [
      {
        text: 'Open in calculator',
        onPress: () => {
          const { id, createdAt: _c, updatedAt: _u, ...fields } = p;
          loadDraft(fields, id);
          router.navigate('/');
        },
      },
      { text: 'Edit', onPress: () => router.push({ pathname: '/product/[id]', params: { id: p.id } }) },
      {
        text: 'Duplicate',
        onPress: async () => {
          if (!isPremium && products.length >= FREE_LIMITS.savedProducts) {
            openPaywall('unlimitedProducts');
            return;
          }
          await duplicateProduct(db, p.id);
          await reload();
        },
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert(`Delete “${p.name}”?`, 'This cannot be undone.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: async () => {
                await deleteProduct(db, p.id);
                await reload();
              },
            },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  async function exportAll(kind: 'csv' | 'pdf') {
    if (!isPremium) {
      openPaywall('export');
      return;
    }
    try {
      const items = products.map((p) => ({ fields: p }));
      if (kind === 'csv') await shareCsv(items, settings.numberStyle, 'profitcalc-products');
      else await sharePdf(items, settings.numberStyle, 'ProfitCalc products');
    } catch (e) {
      Alert.alert('Export failed', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  const header = (
    <View style={styles.header}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search by name or SKU"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Search products"
        style={[styles.search, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
        clearButtonMode="while-editing"
        autoCorrect={false}
      />
      {!isPremium ? (
        <AppText variant="caption" tone="muted">
          {products.length} of {FREE_LIMITS.savedProducts} free saved products used
        </AppText>
      ) : null}
      {products.length > 0 ? (
        <View style={styles.row}>
          <View style={styles.flex}>
            <Button label="Export CSV" variant="secondary" icon="document-text-outline" compact onPress={() => exportAll('csv')} />
          </View>
          <View style={styles.flex}>
            <Button label="Export PDF" variant="secondary" icon="document-outline" compact onPress={() => exportAll('pdf')} />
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
            title={query ? 'No matches' : 'No saved products yet'}
            body={query ? 'Try another name or SKU.' : 'Fill in the calculator and tap “Save product” to keep it here.'}
            action={query ? undefined : <Button label="Open calculator" onPress={() => router.navigate('/')} />}
          />
        )
      }
      renderItem={({ item }) => <ProductCard product={item} onPress={() => openActions(item)} style={settings.numberStyle} />}
    />
  );
}

function ProductCard({ product, onPress, style }: { product: Product; onPress: () => void; style: 'dot' | 'comma' }) {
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
      accessibilityLabel={`${product.name}, profit ${profit}, margin ${margin}`}
      accessibilityHint="Shows actions for this product"
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
    <Card style={styles.card}>
      <View style={styles.cardRow}>
        <View style={styles.flex}>
          <AppText variant="heading" numberOfLines={1}>
            {product.name}
          </AppText>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {[product.sku, product.currency, new Date(product.updatedAt).toLocaleDateString()].filter(Boolean).join(' · ')}
          </AppText>
        </View>
        <View style={styles.right}>
          <AppText variant="heading" tone={negative ? 'negative' : 'positive'}>
            {profit}
          </AppText>
          <AppText variant="caption" tone="muted">
            {margin} margin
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
