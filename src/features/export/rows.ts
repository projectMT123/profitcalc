import { toDecimal, type Decimal } from '../../domain/calc/decimal';
import { calculate } from '../../domain/calc/profit';
import type { CalcResult } from '../../domain/calc/types';
import { formatNumber, getCurrency, type NumberStyle } from '../../domain/currency';
import { toCalcInput, type ProductFields } from '../../domain/product';
import { en, type Strings } from '../../i18n';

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

export function exportColumns(style: NumberStyle, includeDate: boolean, t: Strings = en): ExportColumn[] {
  const h = t.export.headers;
  const money = (d: Decimal, row: ExportRow) => formatNumber(d, getCurrency(row.item.fields.currency).decimals, style);
  const pct = (d: Decimal | null) => (d === null ? '' : formatNumber(d.mul(100), 2, style));
  const ratio = (d: Decimal | null) => (d === null ? '' : formatNumber(d, 2, style));
  const input = (s: string) => formatNumber(toDecimal(s), 2, style);

  const cols: ExportColumn[] = [
    { header: h.name, value: ({ item }) => item.fields.name },
    { header: h.sku, value: ({ item }) => item.fields.sku },
    { header: h.currency, value: ({ item }) => item.fields.currency },
    { header: h.sellingPrice, value: ({ item }) => input(item.fields.sellingPrice) },
    { header: h.priceIncludesVat, value: ({ item }) => (item.fields.priceIncludesVat ? t.export.yes : t.export.no) },
    { header: h.vat, value: ({ item }) => input(item.fields.vatRatePercent) },
    { header: h.discount, value: ({ item }) => input(item.fields.discountPercent) },
    { header: h.productCost, value: ({ item }) => input(item.fields.productCost) },
    { header: h.shipping, value: ({ item }) => input(item.fields.shippingCost) },
    { header: h.packaging, value: ({ item }) => input(item.fields.packagingCost) },
    { header: h.advertising, value: ({ item }) => input(item.fields.advertisingCost) },
    { header: h.otherCosts, value: ({ item }) => input(item.fields.otherCosts) },
    { header: h.marketplacePct, value: ({ item }) => input(item.fields.marketplaceFeePercent) },
    { header: h.marketplaceFixed, value: ({ item }) => input(item.fields.marketplaceFeeFixed) },
    { header: h.paymentPct, value: ({ item }) => input(item.fields.paymentFeePercent) },
    { header: h.paymentFixed, value: ({ item }) => input(item.fields.paymentFeeFixed) },
    { header: h.feesOn, value: ({ item }) => (item.fields.feeBase === 'gross' ? t.export.gross : t.export.net) },
    { header: h.revenueGross, value: (r) => money(r.result.grossRevenue, r) },
    { header: h.revenueNet, value: (r) => money(r.result.netRevenue, r) },
    { header: h.vatAmount, value: (r) => money(r.result.vatAmount, r) },
    { header: h.totalFees, value: (r) => money(r.result.totalFees, r) },
    { header: h.totalCosts, value: (r) => money(r.result.totalCosts, r) },
    { header: h.contribution, value: (r) => money(r.result.contributionMargin, r) },
    { header: h.profit, value: (r) => money(r.result.profit, r) },
    { header: h.margin, value: (r) => pct(r.result.margin) },
    { header: h.markup, value: (r) => pct(r.result.markup) },
    { header: h.roas, value: (r) => ratio(r.result.breakEvenRoas) },
    {
      header: h.breakEvenGross,
      value: (r) => (r.result.breakEvenPriceGross ? money(r.result.breakEvenPriceGross, r) : ''),
    },
  ];
  if (includeDate) {
    cols.unshift({ header: h.date, value: ({ item }) => (item.date ? new Date(item.date).toISOString() : '') });
  }
  return cols;
}

export function computeRows(items: readonly ExportItem[]): ExportRow[] {
  return items.map((item) => ({ item, result: calculate(toCalcInput(item.fields)) }));
}
