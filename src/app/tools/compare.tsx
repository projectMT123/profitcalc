import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { listProducts } from '../../data/productsRepo';
import { calculate } from '../../domain/calc/profit';
import type { CalcResult } from '../../domain/calc/types';
import { formatMoney, formatPercent, formatRatio } from '../../domain/currency';
import { toCalcInput, type Product } from '../../domain/product';
import { useAppTheme, useDb, useSettings } from '../../state/AppContext';
import { AppText, Card, EmptyState, PremiumGate, ResultRow, Screen, Segmented, toneFor } from '../../ui/components';
import { spacing } from '../../ui/theme';

type SortKey = 'profit' | 'margin' | 'roas';

interface Row {
  product: Product;
  result: CalcResult;
}

export default function CompareScreen() {
  const db = useDb();
  const { colors } = useAppTheme();
  const { settings } = useSettings();
  const style = settings.numberStyle;
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<SortKey>('profit');

  useFocusEffect(
    useCallback(() => {
      void listProducts(db).then((list) => {
        setProducts(list);
        setSelected((prev) => (prev.size ? prev : new Set(list.slice(0, 4).map((p) => p.id))));
      });
    }, [db]),
  );

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    for (const p of products) {
      if (!selected.has(p.id)) continue;
      try {
        out.push({ product: p, result: calculate(toCalcInput(p), { roasRevenueBasis: settings.roasBasis }) });
      } catch {
        // skip invalid
      }
    }
    const key = (r: Row) =>
      sort === 'profit' ? r.result.profit : sort === 'margin' ? r.result.margin : r.result.breakEvenRoas;
    return out.sort((a, b) => {
      const ka = key(a);
      const kb = key(b);
      if (ka === null) return 1;
      if (kb === null) return -1;
      // Lower break-even ROAS is better; higher profit and margin are better.
      return sort === 'roas' ? ka.comparedTo(kb) : kb.comparedTo(ka);
    });
  }, [products, selected, sort, settings.roasBasis]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <Screen>
      <PremiumGate feature="comparison">
        {products.length < 2 ? (
          <EmptyState icon="git-compare-outline" title="Save at least two products" body="Saved products can be compared side by side here." />
        ) : (
          <>
            <Card title="Products to compare">
              {products.map((p) => {
                const on = selected.has(p.id);
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => toggle(p.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={p.name}
                    style={styles.check}
                  >
                    <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? colors.primary : colors.textMuted} />
                    <AppText numberOfLines={1} style={{ flex: 1 }}>
                      {p.name}
                    </AppText>
                    <AppText variant="caption" tone="muted">
                      {p.currency}
                    </AppText>
                  </Pressable>
                );
              })}
            </Card>
            <Segmented
              label="Rank by"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'profit', label: 'Profit' },
                { value: 'margin', label: 'Margin' },
                { value: 'roas', label: 'ROAS' },
              ]}
            />
            {rows.map((r, i) => (
              <Card key={r.product.id} title={`${i + 1}. ${r.product.name}`} subtitle={r.product.currency}>
                <ResultRow
                  label="Profit per unit"
                  value={formatMoney(r.result.profit, r.product.currency, { style })}
                  tone={toneFor(r.result.profit)}
                  emphasis
                />
                <ResultRow label="Margin" value={formatPercent(r.result.margin, style)} />
                <ResultRow label="Markup" value={formatPercent(r.result.markup, style)} />
                <ResultRow label="Total fees" value={formatMoney(r.result.totalFees, r.product.currency, { style })} />
                <ResultRow label="Break-even ROAS" value={formatRatio(r.result.breakEvenRoas, style)} />
              </Card>
            ))}
            {new Set(rows.map((r) => r.product.currency)).size > 1 ? (
              <View>
                <AppText variant="caption" tone="muted">
                  Products use different currencies. Profit amounts are not converted, so rank by margin for a fair comparison.
                </AppText>
              </View>
            ) : null}
          </>
        )}
      </PremiumGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  check: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
});
