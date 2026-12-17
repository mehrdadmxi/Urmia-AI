import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { AttachedDocument, AttachedImage } from './storage';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_DOC_BYTES = 4 * 1024 * 1024;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1280;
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

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp']);

export type DocumentParseErrorCode =
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_FILE'
  | 'PDF_READ_ERROR'
  | 'IMAGE_READ_ERROR';

export class DocumentParseError extends Error {
  code: DocumentParseErrorCode;

  constructor(code: DocumentParseErrorCode) {
    super(code);
    this.code = code;
  }
}

export function isImageFile(file: File): boolean {
  if (file.type.startsWith('image/') && file.type !== 'image/svg+xml') {
    return true;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return IMAGE_EXTENSIONS.has(ext);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Invalid image'));
    img.src = src;
  });
}

export async function parseUploadedImage(file: File): Promise<AttachedImage> {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new DocumentParseError('FILE_TOO_LARGE');
  }

  try {
    const rawDataUrl = await readFileAsDataUrl(file);
    const img = await loadImageElement(rawDataUrl);
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;

    const maxSide = Math.max(width, height);
    const minSide = Math.min(width, height);
    const scaleDown = maxSide > MAX_IMAGE_DIMENSION ? MAX_IMAGE_DIMENSION / maxSide : 1;
    const scaleUp = minSide > 0 && minSide < 16 ? 16 / minSide : 1;
    const scale = scaleUp > 1 ? scaleUp : scaleDown;
    const targetW = Math.max(16, Math.round(width * scale));
    const targetH = Math.max(16, Math.round(height * scale));

    const shouldKeepOriginal =
      scale === 1 &&
      rawDataUrl.length <= 280_000 &&
      (file.type === 'image/png' ||
        file.type === 'image/jpeg' ||
        file.type === 'image/webp');

    if (shouldKeepOriginal) {
      return {
        id: crypto.randomUUID(),
        name: file.name || `image-${Date.now()}.png`,
        mimeType: file.type,
        size: file.size,
        dataUrl: rawDataUrl,
        width,
        height,
      };
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        id: crypto.randomUUID(),
        name: file.name || `image-${Date.now()}.png`,
        mimeType: file.type || 'image/png',
        size: file.size,
        dataUrl: rawDataUrl,
        width,
        height,
      };
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);
    const outputMime =
      file.type === 'image/png' && rawDataUrl.length < 350_000
        ? 'image/png'
        : 'image/jpeg';
    const compressedUrl = canvas.toDataURL(outputMime, 0.84);

    return {
      id: crypto.randomUUID(),
      name: file.name || `image-${Date.now()}.${outputMime === 'image/png' ? 'png' : 'jpg'}`,
      mimeType: outputMime,
      size: Math.round((compressedUrl.length * 3) / 4),
      dataUrl: compressedUrl,
      width: targetW,
      height: targetH,
    };
  } catch {
    throw new DocumentParseError('IMAGE_READ_ERROR');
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
  if (file.size > MAX_DOC_BYTES) {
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
