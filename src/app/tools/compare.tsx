import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { listProducts } from '../../data/productsRepo';
import { calculate } from '../../domain/calc/profit';
import type { CalcResult } from '../../domain/calc/types';
import { formatMoney, formatPercent, formatRatio } from '../../domain/currency';
import { toCalcInput, type Product } from '../../domain/product';
import { useAppTheme, useDb, useSettings, useT } from '../../state/AppContext';
import { AppText, Card, EmptyState, PremiumGate, ResultRow, Screen, Segmented, toneFor } from '../../ui/components';
import { spacing } from '../../ui/theme';

type SortKey = 'profit' | 'margin' | 'roas';

interface Row {
  product: Product;
  result: CalcResult;
}

export default function CompareScreen() {
  const db = useDb();
  const t = useT();
  const C = t.compare;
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
          <EmptyState icon="git-compare-outline" title={C.needTwo} body={C.needTwoBody} />
        ) : (
          <>
            <Card title={C.pick}>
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
              label={C.rankBy}
              value={sort}
              onChange={setSort}
              options={[
                { value: 'profit', label: C.profit },
                { value: 'margin', label: C.margin },
                { value: 'roas', label: C.roas },
              ]}
            />
            {rows.map((r, i) => (
              <Card key={r.product.id} title={`${i + 1}. ${r.product.name}`} subtitle={r.product.currency}>
                <ResultRow
                  label={t.results.profitPerUnit}
                  value={formatMoney(r.result.profit, r.product.currency, { style })}
                  tone={toneFor(r.result.profit)}
                  emphasis
                />
                <ResultRow label={t.common.margin} value={formatPercent(r.result.margin, style)} />
                <ResultRow label={t.common.markup} value={formatPercent(r.result.markup, style)} />
                <ResultRow label={C.totalFees} value={formatMoney(r.result.totalFees, r.product.currency, { style })} />
                <ResultRow label={t.results.breakEvenRoas} value={formatRatio(r.result.breakEvenRoas, style)} />
              </Card>
            ))}
            {new Set(rows.map((r) => r.product.currency)).size > 1 ? (
              <View>
                <AppText variant="caption" tone="muted">
                  {C.mixedCurrencies}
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
