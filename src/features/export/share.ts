import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { NumberStyle } from '../../domain/currency';
import { BackupError } from '../../data/backup';
import { en, type Strings } from '../../i18n';
import { buildCsv } from './csv';
import { buildReportHtml } from './pdf';
import type { ExportItem } from './rows';

export class ShareUnavailableError extends Error {
  constructor(message = en.share.unavailable) {
    super(message);
    this.name = 'ShareUnavailableError';
  }
}

function safeFileName(base: string, ext: string): string {
  const cleaned = base.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'profitcalc';
  return `${cleaned}.${ext}`;
}

async function share(uri: string, mimeType: string, UTI: string, dialogTitle: string, t: Strings) {
  if (!(await Sharing.isAvailableAsync())) throw new ShareUnavailableError(t.share.unavailable);
  await Sharing.shareAsync(uri, { mimeType, UTI, dialogTitle });
}

function writeCacheFile(name: string, contents: string): File {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(contents);
  return file;
}

export async function shareCsv(
  items: readonly ExportItem[],
  style: NumberStyle,
  baseName: string,
  includeDate: boolean,
  t: Strings,
) {
  const file = writeCacheFile(safeFileName(baseName, 'csv'), buildCsv(items, style, includeDate, t));
  await share(file.uri, 'text/csv', 'public.comma-separated-values-text', t.share.exportCsv, t);
}

export async function sharePdf(items: readonly ExportItem[], style: NumberStyle, title: string, t: Strings) {
  const html = buildReportHtml(items, { title, style, strings: t });
  const { uri } = await Print.printToFileAsync({ html });
  // Give the PDF a readable name instead of the random print file name.
  const target = new File(Paths.cache, safeFileName(title, 'pdf'));
  if (target.exists) target.delete();
  new File(uri).move(target);
  await share(target.uri, 'application/pdf', 'com.adobe.pdf', t.share.exportPdf, t);
}

export async function shareJson(json: string, fileName: string, t: Strings) {
  const file = writeCacheFile(fileName, json);
  await share(file.uri, 'application/json', 'public.json', t.share.saveBackup, t);
}

/** Lets the user pick a backup file. Returns its text, or null if cancelled. */
export async function pickJsonFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  if (asset.size !== undefined && asset.size > 50 * 1024 * 1024) {
    throw new BackupError('tooLarge');
  }
  return new File(asset.uri).text();
}
