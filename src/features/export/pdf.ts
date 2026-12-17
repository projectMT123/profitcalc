import { toDecimal } from '../../domain/calc/decimal';
import { formatMoney, formatPercent, formatRatio, type NumberStyle } from '../../domain/currency';
import { en, type Strings } from '../../i18n';
import { computeRows, type ExportItem } from './rows';

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface PdfOptions {
  title: string;
  style: NumberStyle;
  strings?: Strings;
  generatedAt?: Date;
}

/** Self-contained HTML (no external assets) rendered to PDF by expo-print. */
export function buildReportHtml(items: readonly ExportItem[], options: PdfOptions): string {
  const { style } = options;
  const t = options.strings ?? en;
  const L = t.export.pdf;
  const when = (options.generatedAt ?? new Date()).toISOString().slice(0, 16).replace('T', ' ');
  const sections = computeRows(items)
    .map(({ item, result: r }) => {
      const f = item.fields;
      const c = f.currency;
      const m = (d: Parameters<typeof formatMoney>[0]) => escapeHtml(formatMoney(d, c, { style }));
      const rows: [string, string][] = [
        [L.customerPays, m(r.grossRevenue)],
        [L.vat, m(r.vatAmount)],
        [L.netRevenue, m(r.netRevenue)],
        [L.productCost, m(toDecimal(f.productCost))],
        [L.shipping, m(toDecimal(f.shippingCost))],
        [L.packaging, m(toDecimal(f.packagingCost))],
        [L.advertising, m(toDecimal(f.advertisingCost))],
        [L.otherCosts, m(toDecimal(f.otherCosts))],
        [L.marketplaceFees, m(r.marketplaceFee)],
        [L.paymentFees, m(r.paymentFee)],
        [L.totalCosts, m(r.totalCosts)],
        [L.contribution, m(r.contributionMargin)],
        [L.profit, m(r.profit)],
        [L.margin, escapeHtml(formatPercent(r.margin, style))],
        [L.markup, escapeHtml(formatPercent(r.markup, style))],
        [L.roas, escapeHtml(formatRatio(r.breakEvenRoas, style))],
        [L.breakEven, r.breakEvenPriceGross ? m(r.breakEvenPriceGross) : '—'],
      ];
      const profitClass = r.profit.isNegative() ? 'neg' : 'pos';
      return `
      <section>
        <h2>${escapeHtml(f.name || t.common.untitledProduct)}${f.sku ? ` <small>${escapeHtml(f.sku)}</small>` : ''}</h2>
        ${item.date ? `<p class="meta">${escapeHtml(new Date(item.date).toISOString().slice(0, 16).replace('T', ' '))}</p>` : ''}
        <p class="headline ${profitClass}">${m(r.profit)} <span>${escapeHtml(formatPercent(r.margin, style))} ${escapeHtml(L.marginWord)}</span></p>
        <table>${rows.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td class="num">${v}</td></tr>`).join('')}</table>
      </section>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="${t.locale}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(options.title)}</title>
<style>
  body { font-family: -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif; color: #0f172a; margin: 32px; }
  header { border-bottom: 2px solid #0f766e; padding-bottom: 8px; margin-bottom: 16px; }
  header h1 { margin: 0; font-size: 22px; color: #0f766e; }
  header p { margin: 4px 0 0; color: #64748b; font-size: 12px; }
  section { page-break-inside: avoid; margin-bottom: 24px; }
  h2 { font-size: 16px; margin: 0 0 4px; }
  h2 small { color: #64748b; font-weight: normal; }
  .meta { color: #64748b; font-size: 11px; margin: 0 0 4px; }
  .headline { font-size: 20px; font-weight: 700; margin: 4px 0 8px; }
  .headline span { font-size: 13px; font-weight: 500; color: #64748b; }
  .pos { color: #047857; } .neg { color: #b91c1c; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  td { padding: 5px 0; border-bottom: 1px solid #e2e8f0; }
  td.num { text-align: right; font-variant-numeric: tabular-nums; }
  footer { color: #94a3b8; font-size: 10px; margin-top: 24px; }
</style></head>
<body>
<header><h1>${escapeHtml(options.title)}</h1><p>${escapeHtml(L.generated(when, items.length))}</p></header>
${sections || `<p>${escapeHtml(L.noItems)}</p>`}
<footer>${escapeHtml(L.footer)}</footer>
</body></html>`;
}
