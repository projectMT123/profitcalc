import { router } from 'expo-router';
import { toDecimal } from '../../domain/calc/decimal';
import { formatMoney, type NumberStyle } from '../../domain/currency';
import type { ProductFields } from '../../domain/product';
import { useT } from '../../state/AppContext';
import { AppText, Card, ListRow } from '../../ui/components';

/** Shows which product a tool is analysing and links back to the calculator. */
export function ToolSource({ fields, style, invalid }: { fields: ProductFields; style: NumberStyle; invalid: boolean }) {
  const t = useT();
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
        title={fields.name.trim() || t.tools.sourceCurrent}
        subtitle={t.tools.sourcePrice(price, fields.priceIncludesVat ? t.common.inclVat : t.common.exclVat)}
        icon="calculator-outline"
        onPress={() => router.navigate('/')}
      />
      {empty ? (
        <AppText variant="caption" tone="muted">
          {t.tools.sourceEmpty}
        </AppText>
      ) : null}
      {invalid ? (
        <AppText variant="caption" tone="negative">
          {t.tools.sourceInvalid}
        </AppText>
      ) : null}
    </Card>
  );
}
