import type { NumberStyle } from '../../domain/currency';
import { en, type Strings } from '../../i18n';
import { computeRows, exportColumns, type ExportItem } from './rows';

/**
 * With comma decimals, spreadsheet apps in those locales expect ";" as the
 * field separator, so it follows the number style.
 */
export function csvDelimiter(style: NumberStyle): ',' | ';' {
  return style === 'comma' ? ';' : ',';
}

/** Escapes a cell and neutralizes spreadsheet formula injection. */
export function csvCell(value: string, delimiter: string): string {
  let v = value;
  if (/^[=+\-@\t\r]/.test(v) && !/^-?\d/.test(v)) v = `'${v}`;
  if (v.includes('"') || v.includes(delimiter) || /[\r\n]/.test(v)) {
    v = `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

export function buildCsv(items: readonly ExportItem[], style: NumberStyle, includeDate = false, t: Strings = en): string {
  const delimiter = csvDelimiter(style);
  const cols = exportColumns(style, includeDate, t);
  const lines = [cols.map((c) => csvCell(c.header, delimiter)).join(delimiter)];
  for (const row of computeRows(items)) {
    lines.push(cols.map((c) => csvCell(c.value(row), delimiter)).join(delimiter));
  }
  // BOM so Excel opens UTF-8 (Cyrillic names, currency symbols) correctly.
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
