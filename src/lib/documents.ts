import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { AttachedDocument } from './storage';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_TEXT_CHARS = 80000;

const TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'markdown',
  'csv',
  'tsv',
  'json',
  'jsonl',
  'ts',
  'tsx',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'py',
  'html',
  'htm',
  'css',
  'scss',
  'sql',
  'yml',
  'yaml',
  'toml',
  'xml',
  'svg',
  'sh',
  'bash',
  'env',
  'log',
  'rs',
  'go',
  'java',
  'c',
  'cpp',
  'h',
  'php',
]);

export type DocumentParseErrorCode =
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_FILE'
  | 'PDF_READ_ERROR';

export class DocumentParseError extends Error {
  code: DocumentParseErrorCode;

  constructor(code: DocumentParseErrorCode) {
    super(code);
    this.code = code;
  }
}

async function extractPdfText(file: File): Promise<string> {
  try {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: buffer });
    const pdf = await loadingTask.promise;
    const pages: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (pageText) {
        pages.push(`[Page ${pageNum}]\n${pageText}`);
      }
    }

    return pages.join('\n\n');
  } catch {
    throw new DocumentParseError('PDF_READ_ERROR');
  }
}

export async function parseUploadedFile(file: File): Promise<AttachedDocument> {
  if (file.size > MAX_FILE_BYTES) {
    throw new DocumentParseError('FILE_TOO_LARGE');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  let content = '';

  if (ext === 'pdf' || file.type === 'application/pdf') {
    content = await extractPdfText(file);
  } else if (
    TEXT_EXTENSIONS.has(ext) ||
    file.type.startsWith('text/') ||
    file.type === 'application/json' ||
    file.type === 'application/xml'
  ) {
    content = await file.text();
  } else {
    throw new DocumentParseError('UNSUPPORTED_FILE');
  }

  const normalized = content.trim().slice(0, MAX_TEXT_CHARS);
  if (!normalized) {
    throw new DocumentParseError(
      ext === 'pdf' ? 'PDF_READ_ERROR' : 'UNSUPPORTED_FILE'
    );
  }

  return {
    id: crypto.randomUUID(),
    name: file.name,
    size: file.size,
    content: normalized,
  };
}
