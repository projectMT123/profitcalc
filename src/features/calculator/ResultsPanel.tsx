import { StyleSheet, View } from 'react-native';
import { ZERO } from '../../domain/calc/decimal';
import type { CalcResult } from '../../domain/calc/types';
import { formatMoney, formatPercent, formatRatio, type NumberStyle } from '../../domain/currency';
import { AppText, Card, Divider, PremiumBadge, ResultRow, StatTile, toneFor } from '../../ui/components';
import { spacing } from '../../ui/theme';

export function SummaryTiles({ result, currency, style }: { result: CalcResult | null; currency: string; style: NumberStyle }) {
  const profit = result?.profit ?? ZERO;
  return (
    <View style={styles.tiles}>
      <StatTile
        label="Profit per unit"
        value={formatMoney(profit, currency, { style })}
        tone={toneFor(result ? profit : null)}
      />
      <StatTile label="Margin" value={formatPercent(result?.margin ?? null, style)} tone={toneFor(result?.margin ?? null)} />
      <StatTile label="Markup" value={formatPercent(result?.markup ?? null, style)} />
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
  const m = (d: Parameters<typeof formatMoney>[0]) => formatMoney(d, currency, { style });
  const neg = (d: Parameters<typeof formatMoney>[0]) => (d.isZero() ? m(d) : `−${m(d)}`);
  return (
    <Card title="Breakdown per unit">
      <ResultRow label="Customer pays (incl. VAT)" value={m(result.grossRevenue)} />
      {!result.discountAmountGross.isZero() ? <ResultRow label="Discount given" value={neg(result.discountAmountGross)} /> : null}
      <ResultRow label="VAT" value={neg(result.vatAmount)} />
      <ResultRow label="Net revenue" value={m(result.netRevenue)} emphasis />
      <Divider />
      <ResultRow label="Marketplace fees" value={neg(result.marketplaceFee)} />
      <ResultRow label="Payment fees" value={neg(result.paymentFee)} />
      <ResultRow label="Product and fulfilment costs" value={neg(result.variableCosts.sub(result.totalFees))} />
      <ResultRow label="Contribution margin" value={m(result.contributionMargin)} tone={toneFor(result.contributionMargin)} hint="Before advertising" />
      <ResultRow label="Advertising" value={neg(result.totalCosts.sub(result.variableCosts))} />
      <Divider />
      <ResultRow label="Profit" value={m(result.profit)} tone={toneFor(result.profit)} emphasis />
      <ResultRow
        label="Break-even price"
        value={result.breakEvenPriceGross ? m(result.breakEvenPriceGross) : 'Not reachable'}
        hint="Incl. VAT, after discount"
      />
      <Divider />
      <View style={styles.premiumHeader}>
        <AppText variant="label" tone="muted">
          Advertising metrics
        </AppText>
        {!isPremium ? <PremiumBadge /> : null}
      </View>
      <ResultRow
        label="Contribution margin ratio"
        value={isPremium ? formatPercent(result.contributionMarginRatio, style) : '•••'}
      />
      <ResultRow label="Break-even ROAS" value={isPremium ? formatRatio(result.breakEvenRoas, style) : '•••'} />
      <ResultRow label="Break-even ACoS" value={isPremium ? formatPercent(result.breakEvenAcos, style) : '•••'} />
    </Card>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  premiumHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
