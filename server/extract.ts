import { randomUUID } from 'node:crypto';
import { extractText, getDocumentProxy } from 'unpdf';
import { parse } from 'csv-parse/sync';
import type { Doc } from './types';

const MAX_CHARS = 200_000;

export async function extract(name: string, data: Buffer): Promise<Doc> {
  const ext = name.toLowerCase().split('.').pop();
  let pages: string[];
  if (ext === 'pdf') {
    if (data.subarray(0, 5).toString() !== '%PDF-') throw new Error('Not a valid PDF file');
    const pdf = await getDocumentProxy(new Uint8Array(data)).catch(() => { throw new Error('PDF is corrupt or password protected'); });
    if (pdf.numPages > 100) throw new Error('PDF exceeds 100 pages');
    pages = (await extractText(pdf, { mergePages: false })).text;
  } else if (ext === 'txt' || ext === 'csv') {
    if (data.includes(0)) throw new Error('File contains binary data');
    let text: string;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(data); }
    catch { throw new Error('File is not UTF-8 text'); }
    if (ext === 'csv') {
      const rows: string[][] = parse(text, { skip_empty_lines: true, trim: true, bom: true });
      const [head = [], ...body] = rows;
      const pairs = head.join().toLowerCase() === 'field,value';
      text = body.map(r => pairs ? `${r[0]}: ${r[1]}` : r.map((v, i) => `${head[i]}: ${v}`).join('\n')).join('\n');
    }
    pages = [text];
  } else throw new Error('Unsupported type. Use PDF, TXT or CSV');
  if (!pages.join('').trim()) throw new Error('No readable text (scanned PDFs need OCR)');
  if (pages.join('').length > MAX_CHARS) throw new Error(`Text exceeds ${MAX_CHARS} characters`);
  return { id: randomUUID(), name, pages };
}
