export type WorkspaceMode = 'general' | 'coding' | 'document';
export type AppLang = 'fa' | 'en';
export type AppTheme = 'light' | 'dark';

export interface CloudflareModelOption {
  id: string;
  label: string;
  provider: string;
  bestFor: WorkspaceMode[];
  contextLabel: string;
  supportsVision?: boolean;
  isVisionSpecialist?: boolean;
  roleFa: string;
  roleEn: string;
  descriptionFa: string;
  descriptionEn: string;
}

export const DEFAULT_VISION_MODEL_ID = '@cf/google/gemma-4-26b-a4b-it';
export const FREEAI_CODING_MODEL_ID = 'auto/coding:free';

export const CLOUDFLARE_MODELS: CloudflareModelOption[] = [
  {
    id: '@cf/google/gemma-4-26b-a4b-it',
    label: 'Gemma 4 26B Vision',
    provider: 'Google',
    bestFor: ['general', 'coding', 'document'],
    contextLabel: '256K · Vision',
    supportsVision: true,
    roleFa: 'تحلیل تصویر، اسناد طولانی و چت فارسی',
    roleEn: 'Vision, Long Context & General',
    descriptionFa: 'بهترین گزینه برای بررسی عکس و اسکرین‌شات، اسناد بسیار طولانی و مکالمه فارسی با مصرف کم سهمیه',
    descriptionEn: 'Multimodal vision + text with 256K context & ultra-low neuron cost',
  },
  {
    id: '@cf/moondream/moondream3.1-9B-A2B',
    label: 'Moondream 3.1 Vision',
    provider: 'Moondream',
    bestFor: ['document', 'general'],
    contextLabel: 'Vision · 9B MoE',
    supportsVision: true,
    isVisionSpecialist: true,
    roleFa: 'تخصصی درک و توصیف سریع تصویر',
    roleEn: 'Dedicated Fast Vision',
    descriptionFa: 'مدل تخصصی و سبک برای تشخیص جزئیات عکس، اشیا و پاسخ سریع درباره تصاویر',
    descriptionEn: 'Fast Cloudflare-hosted edge vision model specialized in image understanding',
  },
  {
    id: '@cf/meta/llama-4-scout-17b-16e-instruct',
    label: 'Llama 4 Scout 17B Vision',
    provider: 'Meta',
    bestFor: ['general', 'document', 'coding'],
    contextLabel: '128K · Vision',
    supportsVision: true,
    roleFa: 'چندرسانه‌ای و تحلیل هم‌زمان تصویر و متن',
    roleEn: 'Multimodal Visual Reasoning',
    descriptionFa: 'مناسب تحلیل ترکیبی تصویر و متن طولانی، بررسی رابط کاربری و گفتگوی چندمرحله‌ای',
    descriptionEn: 'Multimodal Llama 4 model for visual reasoning and long-context chats',
  },
  {
    id: '@cf/qwen/qwen3.8-27b',
    label: 'Qwen 3.8 27B Vision',
    provider: 'Qwen',
    bestFor: ['general', 'coding', 'document'],
    contextLabel: '64K · Vision',
    supportsVision: true,
    roleFa: 'استدلال پیشرفته، فارسی قوی و تصویر',
    roleEn: 'Reasoning, Coding & Vision',
    descriptionFa: 'قدرتمند در استدلال پیچیده، نگارش دقیق فارسی، حل مسئله، کدنویسی و تحلیل تصویر',
    descriptionEn: 'Modern multimodal reasoning model for Persian, coding, and vision',
  },
  {
    id: '@cf/zai-org/glm-4.7-flash',
    label: 'GLM 4.7 Flash',
    provider: 'Z.ai',
    bestFor: ['general', 'coding', 'document'],
    contextLabel: '128K · Fast',
    roleFa: 'سریع و فوق‌العاده کم‌مصرف در سهمیه',
    roleEn: 'Fast & Free-Tier Efficient',
    descriptionFa: 'سرعت بالا با کمترین مصرف سهمیه رایگان کلودفلر؛ مناسب چت روزمره، خلاصه‌سازی و کد سبک',
    descriptionEn: 'Ultra-low-cost fast reasoning and coding model for free tier',
  },
  {
    id: '@cf/openai/gpt-oss-20b',
    label: 'GPT-OSS 20B',
    provider: 'OpenAI',
    bestFor: ['coding', 'document', 'general'],
    contextLabel: '128K · Reasoning',
    roleFa: 'استدلال منطقی، تحلیل و برنامه‌نویسی',
    roleEn: 'Logic, Analysis & Coding',
    descriptionFa: 'مدل متن‌باز OpenAI برای استدلال گام‌به‌گام، تحلیل ساختاریافته و حل مسائل برنامه‌نویسی',
    descriptionEn: 'Open-weight reasoning model for logic, analysis, and coding',
  },
  {
    id: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    label: 'Llama 3.3 70B Fast',
    provider: 'Meta',
    bestFor: ['general', 'document'],
    contextLabel: '128K',
    roleFa: 'چت جامع، ترجمه و تولید محتوا',
    roleEn: 'All-Round Chat & Translation',
    descriptionFa: 'قدرتمند و متعادل برای مکالمه روزمره، ترجمه روان، ایده‌پردازی و جمع‌بندی متن',
    descriptionEn: 'Fast multilingual model for general chat, writing, and synthesis',
  },
  {
    id: '@cf/meta/llama-3.1-8b-instruct-fast',
    label: 'Llama 3.1 8B Ultra-Fast',
    provider: 'Meta',
    bestFor: ['general'],
    contextLabel: '128K',
    roleFa: 'پاسخ‌دهی فوری و کارهای سبک',
    roleEn: 'Instant Lightweight Q&A',
    descriptionFa: 'سریع‌ترین پاسخ‌دهی با کمترین تاخیر برای سوالات کوتاه، دستورات ساده و چت سریع',
    descriptionEn: 'Ultra-low-latency model for instant everyday answers',
  },
  {
    id: FREEAI_CODING_MODEL_ID,
    label: 'FreeAI Auto Coding',
    provider: 'FreeAI',
    bestFor: ['coding', 'general'],
    contextLabel: '128K · FreeAI',
    roleFa: 'کدنویسی هوشمند (مسیریاب خودکار FreeAI)',
    roleEn: 'Auto Best Free Coding Model',
    descriptionFa: 'اتصال به سرویس FreeAI؛ انتخاب خودکار قوی‌ترین مدل رایگان کدنویسی برای برنامه‌نویسی و دیباگ',
    descriptionEn: 'Routes via FreeAI to the strongest available free coding model for code & debugging',
  },
  {
    id: '@cf/qwen/qwen2.5-coder-32b-instruct',
    label: 'Qwen 2.5 Coder 32B',
    provider: 'Qwen',
    bestFor: ['coding'],
    contextLabel: '32K',
    roleFa: 'کدنویسی تخصصی، دیباگ و بازنویسی',
    roleEn: 'Dedicated Software & Debug',
    descriptionFa: 'مدل تخصصی برنامه‌نویسی برای نوشتن کد تمیز، پیدا کردن باگ، ریفکتور و طراحی معماری',
    descriptionEn: 'Specialized for software engineering, code review, and debugging',
  },
];

export const DEFAULT_MODEL_ID = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

const DEPRECATED_MODEL_REPLACEMENTS: Record<string, string> = {
  '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b': '@cf/qwen/qwen3.8-27b',
  '@cf/qwen/qwq-32b': '@cf/qwen/qwen3.8-27b',
  '@cf/qwen/qwen3-30b-a3b-fp8': '@cf/zai-org/glm-4.7-flash',
};

const ACTIVE_MODEL_ID_SET = new Set(CLOUDFLARE_MODELS.map((m) => m.id));

export function resolveActiveModelId(modelId?: string): string {
  if (!modelId) return DEFAULT_MODEL_ID;
  const migrated = DEPRECATED_MODEL_REPLACEMENTS[modelId] ?? modelId;
  return ACTIVE_MODEL_ID_SET.has(migrated) ? migrated : DEFAULT_MODEL_ID;
}

export function isVisionModel(modelId: string): boolean {
  const activeId = resolveActiveModelId(modelId);
  return Boolean(CLOUDFLARE_MODELS.find((m) => m.id === activeId)?.supportsVision);
}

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
        ? 'You are Urmia AI, a precise document and image analyst and research assistant. Ground your answers strictly in the attached document contents or images when provided, cite filenames or visual details clearly, summarize key findings with structured headings or tables, and state clearly if something is not visible or found.'
        : 'You are Urmia AI, a versatile personal AI assistant capable of understanding text, code, documents, and images. Give clear, accurate, well-structured answers in Markdown.';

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
