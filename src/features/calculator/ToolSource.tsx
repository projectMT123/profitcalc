import { router } from 'expo-router';
import { toDecimal } from '../../domain/calc/decimal';
import { formatMoney, type NumberStyle } from '../../domain/currency';
import type { ProductFields } from '../../domain/product';
import { AppText, Card, ListRow } from '../../ui/components';

/** Shows which product a tool is analysing and links back to the calculator. */
export function ToolSource({ fields, style, invalid }: { fields: ProductFields; style: NumberStyle; invalid: boolean }) {
  const price = (() => {
    try {
      return formatMoney(toDecimal(fields.sellingPrice), fields.currency, { style });
    } catch {
      return '—';
    }
  })();
  const empty = fields.sellingPrice.trim() === '' && fields.productCost.trim() === '';
  return (
    <Card>
      <ListRow
        title={fields.name.trim() || 'Current calculation'}
        subtitle={`Price ${price}${fields.priceIncludesVat ? ' incl. VAT' : ' excl. VAT'} · Tap to edit in the calculator`}
        icon="calculator-outline"
        onPress={() => router.navigate('/')}
      />
      {empty ? (
        <AppText variant="caption" tone="muted">
          Enter a price and costs in the calculator, or open a saved product, to use this tool.
        </AppText>
      ) : null}
      {invalid ? (
        <AppText variant="caption" tone="negative">
          The calculator has invalid values. Fix them to see results.
        </AppText>
      ) : null}
    </Card>
  );
}
