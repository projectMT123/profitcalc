import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { NumberStyle } from '../../domain/currency';
import { buildCsv } from './csv';
import { buildReportHtml } from './pdf';
import type { ExportItem } from './rows';

export class ShareUnavailableError extends Error {
  constructor() {
    super('Sharing is not available on this device.');
    this.name = 'ShareUnavailableError';
  }
}

function safeFileName(base: string, ext: string): string {
  const cleaned = base.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'profitcalc';
  return `${cleaned}.${ext}`;
}

async function share(uri: string, mimeType: string, UTI: string, dialogTitle: string) {
  if (!(await Sharing.isAvailableAsync())) throw new ShareUnavailableError();
  await Sharing.shareAsync(uri, { mimeType, UTI, dialogTitle });
}

function writeCacheFile(name: string, contents: string): File {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(contents);
  return file;
}

export async function shareCsv(items: readonly ExportItem[], style: NumberStyle, baseName: string, includeDate = false) {
  const file = writeCacheFile(safeFileName(baseName, 'csv'), buildCsv(items, style, includeDate));
  await share(file.uri, 'text/csv', 'public.comma-separated-values-text', 'Export CSV');
}

export async function sharePdf(items: readonly ExportItem[], style: NumberStyle, title: string) {
  const html = buildReportHtml(items, { title, style });
  const { uri } = await Print.printToFileAsync({ html });
  // Give the PDF a readable name instead of the random print file name.
  const target = new File(Paths.cache, safeFileName(title, 'pdf'));
  if (target.exists) target.delete();
  new File(uri).move(target);
  await share(target.uri, 'application/pdf', 'com.adobe.pdf', 'Export PDF');
}

export async function shareJson(json: string, fileName: string) {
  const file = writeCacheFile(fileName, json);
  await share(file.uri, 'application/json', 'public.json', 'Save backup');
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
    throw new Error('This file is too large to be a ProfitCalc backup.');
  }
  return new File(asset.uri).text();
}
