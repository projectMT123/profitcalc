import { toDecimal, type Decimal } from '../../domain/calc/decimal';
import { calculate } from '../../domain/calc/profit';
import type { CalcResult } from '../../domain/calc/types';
import { formatNumber, getCurrency, type NumberStyle } from '../../domain/currency';
import { toCalcInput, type ProductFields } from '../../domain/product';

export interface ExportItem {
  fields: ProductFields;
  /** Optional timestamp, e.g. for history entries. */
  date?: number;
}

export interface ExportRow {
  item: ExportItem;
  result: CalcResult;
}

export interface ExportColumn {
  header: string;
  value: (row: ExportRow) => string;
}

export function exportColumns(style: NumberStyle, includeDate: boolean): ExportColumn[] {
  const money = (d: Decimal, row: ExportRow) => formatNumber(d, getCurrency(row.item.fields.currency).decimals, style);
  const pct = (d: Decimal | null) => (d === null ? '' : formatNumber(d.mul(100), 2, style));
  const ratio = (d: Decimal | null) => (d === null ? '' : formatNumber(d, 2, style));
  const input = (s: string) => formatNumber(toDecimal(s), 2, style);

  const cols: ExportColumn[] = [
    { header: 'Name', value: ({ item }) => item.fields.name },
    { header: 'SKU', value: ({ item }) => item.fields.sku },
    { header: 'Currency', value: ({ item }) => item.fields.currency },
    { header: 'Selling price', value: ({ item }) => input(item.fields.sellingPrice) },
    { header: 'Price includes VAT', value: ({ item }) => (item.fields.priceIncludesVat ? 'yes' : 'no') },
    { header: 'VAT %', value: ({ item }) => input(item.fields.vatRatePercent) },
    { header: 'Discount %', value: ({ item }) => input(item.fields.discountPercent) },
    { header: 'Product cost', value: ({ item }) => input(item.fields.productCost) },
    { header: 'Shipping', value: ({ item }) => input(item.fields.shippingCost) },
    { header: 'Packaging', value: ({ item }) => input(item.fields.packagingCost) },
    { header: 'Advertising', value: ({ item }) => input(item.fields.advertisingCost) },
    { header: 'Other costs', value: ({ item }) => input(item.fields.otherCosts) },
    { header: 'Marketplace fee %', value: ({ item }) => input(item.fields.marketplaceFeePercent) },
    { header: 'Marketplace fixed fee', value: ({ item }) => input(item.fields.marketplaceFeeFixed) },
    { header: 'Payment fee %', value: ({ item }) => input(item.fields.paymentFeePercent) },
    { header: 'Payment fixed fee', value: ({ item }) => input(item.fields.paymentFeeFixed) },
    { header: 'Fees charged on', value: ({ item }) => item.fields.feeBase },
    { header: 'Revenue (gross)', value: (r) => money(r.result.grossRevenue, r) },
    { header: 'Revenue (net)', value: (r) => money(r.result.netRevenue, r) },
    { header: 'VAT', value: (r) => money(r.result.vatAmount, r) },
    { header: 'Total fees', value: (r) => money(r.result.totalFees, r) },
    { header: 'Total costs', value: (r) => money(r.result.totalCosts, r) },
    { header: 'Contribution margin', value: (r) => money(r.result.contributionMargin, r) },
    { header: 'Profit', value: (r) => money(r.result.profit, r) },
    { header: 'Margin %', value: (r) => pct(r.result.margin) },
    { header: 'Markup %', value: (r) => pct(r.result.markup) },
    { header: 'Break-even ROAS', value: (r) => ratio(r.result.breakEvenRoas) },
    {
      header: 'Break-even price (gross)',
      value: (r) => (r.result.breakEvenPriceGross ? money(r.result.breakEvenPriceGross, r) : ''),
    },
  ];
  if (includeDate) {
    cols.unshift({ header: 'Date', value: ({ item }) => (item.date ? new Date(item.date).toISOString() : '') });
  }
  return cols;
}

export function computeRows(items: readonly ExportItem[]): ExportRow[] {
  return items.map((item) => ({ item, result: calculate(toCalcInput(item.fields)) }));
}
