export type WorkspaceMode = 'general' | 'coding' | 'document';
export type AppLang = 'fa' | 'en';
export type AppTheme = 'light' | 'dark';

export interface CloudflareModelOption {
  id: string;
  label: string;
  provider: string;
  bestFor: WorkspaceMode[];
  contextLabel: string;
  descriptionFa: string;
  descriptionEn: string;
}

export const CLOUDFLARE_MODELS: CloudflareModelOption[] = [
  {
    id: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    label: 'Llama 3.3 70B Fast',
    provider: 'Meta',
    bestFor: ['general', 'document'],
    contextLabel: '128K',
    descriptionFa: 'سریع و قدرتمند برای مکالمه روزمره، ترجمه و تحلیل متن',
    descriptionEn: 'Fast multilingual model for general chat and synthesis',
  },
  {
    id: '@cf/meta/llama-3.1-8b-instruct-fast',
    label: 'Llama 3.1 8B Ultra-Fast',
    provider: 'Meta',
    bestFor: ['general'],
    contextLabel: '128K',
    descriptionFa: 'پاسخ‌دهی فوری و بسیار سریع برای گفتگوهای روزمره',
    descriptionEn: 'Ultra-low-latency model for instant everyday answers',
  },
  {
    id: '@cf/qwen/qwen2.5-coder-32b-instruct',
    label: 'Qwen 2.5 Coder 32B',
    provider: 'Qwen',
    bestFor: ['coding'],
    contextLabel: '32K',
    descriptionFa: 'تخصصی برای نوشتن، دیباگ و بازنویسی کدهای فنی',
    descriptionEn: 'Specialized for software engineering and debugging',
  },
  {
    id: '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b',
    label: 'DeepSeek R1 Distill 32B',
    provider: 'DeepSeek',
    bestFor: ['coding', 'document'],
    contextLabel: '32K',
    descriptionFa: 'مناسب استدلال گام‌به‌گام، ریاضی و تحلیل مسائل پیچیده',
    descriptionEn: 'Step-by-step reasoning for complex engineering and logic',
  },
  {
    id: '@cf/qwen/qwen3.8-27b',
    label: 'Qwen 3.8 27B',
    provider: 'Qwen',
    bestFor: ['general', 'coding', 'document'],
    contextLabel: '64K',
    descriptionFa: 'مدل چندمنظوره جدید با دقت بالا در زبان فارسی و انگلیسی',
    descriptionEn: 'Balanced modern multilingual open-weight model',
  },
];

export const DEFAULT_MODEL_ID = CLOUDFLARE_MODELS[0].id;

export function buildSystemInstruction(params: {
  mode: WorkspaceMode;
  customPrompt?: string;
  lang: AppLang;
  fastMode?: boolean;
}): string {
  const { mode, customPrompt, lang, fastMode = true } = params;

  const baseRole =
    mode === 'coding'
      ? 'You are Urmia AI, a senior software engineer and coding assistant. Provide clean, well-structured, production-ready code using fenced Markdown code blocks with explicit language tags, concise explanations, and edge-case awareness.'
      : mode === 'document'
        ? 'You are Urmia AI, a precise document analyst and research assistant. Ground your answers strictly in the attached document contents when provided, cite filenames or sections clearly, summarize key findings with structured headings or tables, and state clearly if something is not found in the attached files.'
        : 'You are Urmia AI, a versatile personal AI assistant. Give clear, accurate, well-structured answers in Markdown.';

  const speedRule = fastMode
    ? 'Start answering directly and concisely without unnecessary preamble or filler.'
    : 'Provide thorough, well-reasoned details.';

  const languageRule =
    lang === 'fa'
      ? 'Respond in clear, natural Persian by default unless the user writes in English or requests another language. Keep code snippets, technical identifiers, and terminal commands in standard English.'
      : 'Respond in the same language as the user prompt (English or Persian).';

  const customSection = customPrompt?.trim()
    ? `\n\nUser Custom Instructions:\n${customPrompt.trim()}`
    : '';

  return `${baseRole}\n${speedRule}\n${languageRule}${customSection}`;
}
