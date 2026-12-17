import { StyleSheet, View } from 'react-native';
import { ZERO } from '../../domain/calc/decimal';
import type { CalcResult } from '../../domain/calc/types';
import { formatMoney, formatPercent, formatRatio, type NumberStyle } from '../../domain/currency';
import { AppText, Card, Divider, PremiumBadge, ResultRow, StatTile, toneFor } from '../../ui/components';
import { useT } from '../../state/AppContext';
import { spacing } from '../../ui/theme';

export function SummaryTiles({ result, currency, style }: { result: CalcResult | null; currency: string; style: NumberStyle }) {
  const t = useT();
  const profit = result?.profit ?? ZERO;
  return (
    <View style={styles.tiles}>
      <StatTile
        label={t.results.profitPerUnit}
        value={formatMoney(profit, currency, { style })}
        tone={toneFor(result ? profit : null)}
      />
      <StatTile label={t.common.margin} value={formatPercent(result?.margin ?? null, style)} tone={toneFor(result?.margin ?? null)} />
      <StatTile label={t.common.markup} value={formatPercent(result?.markup ?? null, style)} />
    </View>
  );
}

export function ResultsBreakdown({
  result,
  currency,
  style,
  isPremium,
}: {
  result: CalcResult;
  currency: string;
  style: NumberStyle;
  isPremium: boolean;
}) {
  const t = useT();
  const r = t.results;
  const m = (d: Parameters<typeof formatMoney>[0]) => formatMoney(d, currency, { style });
  const neg = (d: Parameters<typeof formatMoney>[0]) => (d.isZero() ? m(d) : `−${m(d)}`);
  return (
    <Card title={r.breakdown}>
      <ResultRow label={r.customerPays} value={m(result.grossRevenue)} />
      {!result.discountAmountGross.isZero() ? <ResultRow label={r.discountGiven} value={neg(result.discountAmountGross)} /> : null}
      <ResultRow label={r.vat} value={neg(result.vatAmount)} />
      <ResultRow label={r.netRevenue} value={m(result.netRevenue)} emphasis />
      <Divider />
      <ResultRow label={r.marketplaceFees} value={neg(result.marketplaceFee)} />
      <ResultRow label={r.paymentFees} value={neg(result.paymentFee)} />
      <ResultRow label={r.productFulfilment} value={neg(result.variableCosts.sub(result.totalFees))} />
      <ResultRow label={r.contributionMargin} value={m(result.contributionMargin)} tone={toneFor(result.contributionMargin)} hint={r.beforeAdvertising} />
      <ResultRow label={r.advertising} value={neg(result.totalCosts.sub(result.variableCosts))} />
      <Divider />
      <ResultRow label={r.profit} value={m(result.profit)} tone={toneFor(result.profit)} emphasis />
      <ResultRow
        label={r.breakEvenPrice}
        value={result.breakEvenPriceGross ? m(result.breakEvenPriceGross) : r.notReachable}
        hint={r.breakEvenPriceHint}
      />
      <Divider />
      <View style={styles.premiumHeader}>
        <AppText variant="label" tone="muted">
          {r.adMetrics}
        </AppText>
        {!isPremium ? <PremiumBadge /> : null}
      </View>
      <ResultRow
        label={r.contributionRatio}
        value={isPremium ? formatPercent(result.contributionMarginRatio, style) : '•••'}
      />
      <ResultRow label={r.breakEvenRoas} value={isPremium ? formatRatio(result.breakEvenRoas, style) : '•••'} />
      <ResultRow label={r.breakEvenAcos} value={isPremium ? formatPercent(result.breakEvenAcos, style) : '•••'} />
    </Card>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  premiumHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
