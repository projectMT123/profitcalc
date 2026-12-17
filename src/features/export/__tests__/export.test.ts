import { emptyProductFields } from '../../../domain/product';
import { buildCsv, csvCell, csvDelimiter } from '../csv';
import { buildReportHtml, escapeHtml } from '../pdf';

const item = {
  fields: {
    ...emptyProductFields(),
    name: 'Чаша "Deluxe", 300ml',
    sku: '=HYPERLINK("x")',
    sellingPrice: '118',
    productCost: '50',
  },
};

describe('csv', () => {
  it('chooses the delimiter from the number style', () => {
    expect(csvDelimiter('comma')).toBe(';');
    expect(csvDelimiter('dot')).toBe(',');
  });

  it('quotes and escapes cells', () => {
    expect(csvCell('a,b', ',')).toBe('"a,b"');
    expect(csvCell('say "hi"', ',')).toBe('"say ""hi"""');
    expect(csvCell('line\nbreak', ';')).toBe('"line\nbreak"');
    expect(csvCell('plain', ',')).toBe('plain');
  });

  it('neutralizes formula injection but keeps negative numbers', () => {
    expect(csvCell('=1+1', ',')).toBe("'=1+1");
    expect(csvCell('@cmd', ',')).toBe("'@cmd");
    expect(csvCell('-12.50', ',')).toBe('-12.50');
    expect(csvCell('−12,50', ';')).toBe('−12,50');
  });

  it('builds a CSV with BOM, header and computed values', () => {
    const csv = buildCsv([item], 'dot');
    expect(csv.startsWith('\uFEFFName,SKU,Currency')).toBe(true);
    const [, row] = csv.trim().split('\r\n');
    expect(row).toContain('"Чаша ""Deluxe"", 300ml"');
    expect(row).toContain(`"'=HYPERLINK(""x"")"`);
    expect(row).toContain(',50.00,'); // profit: 100 net − 50
    expect(row).toContain(',MKD,');
  });

  it('uses semicolons and comma decimals in comma style', () => {
    const csv = buildCsv([item], 'comma', true);
    const [header, row] = csv.trim().split('\r\n');
    expect(csv.startsWith('\uFEFFDate;Name')).toBe(true);
    expect(header!.startsWith('Date;Name')).toBe(true);
    expect(row).toContain(';118,00;');
  });

  it('handles an empty list', () => {
    expect(buildCsv([], 'dot').trim().split('\r\n')).toHaveLength(1);
  });
});

describe('pdf html', () => {
  it('escapes user text', () => {
    expect(escapeHtml(`<b>"x" & 'y'</b>`)).toBe('&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;');
  });

  it('renders a report with escaped names and results', () => {
    const html = buildReportHtml([{ ...item, fields: { ...item.fields, name: '<script>' } }], {
      title: 'Report',
      style: 'comma',
      generatedAt: new Date('2026-01-01T10:00:00Z'),
    });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('50,00 ден');
    expect(html).toContain('2026-01-01 10:00');
  });

  it('renders an empty report', () => {
    expect(buildReportHtml([], { title: 'Empty', style: 'dot' })).toContain('No items.');
  });
});
