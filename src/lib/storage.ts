import {
  DEFAULT_MODEL_ID,
  resolveActiveModelId,
  type AppLang,
  type AppTheme,
  type WorkspaceMode,
} from './models';

export interface AttachedDocument {
  id: string;
  name: string;
  size: number;
  content: string;
}

export interface AttachedImage {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  width?: number;
  height?: number;
}

export interface ChatMessageImage {
  name: string;
  mimeType: string;
  dataUrl: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  documents?: Array<{
    name: string;
    charCount: number;
  }>;
  images?: ChatMessageImage[];
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  mode: WorkspaceMode;
  model: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface AppSettings {
  lang: AppLang;
  theme: AppTheme;
  defaultModel: string;
  customPrompt: string;
  fastMode: boolean;
  autoSpeak: boolean;
}

const CONVERSATIONS_KEY = 'parsedge_conversations_v1';
const SETTINGS_KEY = 'parsedge_settings_v3';
const LEGACY_SETTINGS_KEY = 'parsedge_settings_v2';

export const DEFAULT_SETTINGS: AppSettings = {
  lang: 'fa',
  theme: 'dark',
  defaultModel: DEFAULT_MODEL_ID,
  customPrompt: '',
  fastMode: true,
  autoSpeak: false,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return {
        lang: parsed.lang === 'en' ? 'en' : 'fa',
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        defaultModel: resolveActiveModelId(
          typeof parsed.defaultModel === 'string' && parsed.defaultModel.length > 0
            ? parsed.defaultModel
            : DEFAULT_MODEL_ID
        ),
        customPrompt: typeof parsed.customPrompt === 'string' ? parsed.customPrompt : '',
        fastMode: typeof parsed.fastMode === 'boolean' ? parsed.fastMode : true,
        autoSpeak: typeof parsed.autoSpeak === 'boolean' ? parsed.autoSpeak : false,
      };
    }

    const legacyRaw = localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Partial<AppSettings>;
      return {
        lang: legacy.lang === 'en' ? 'en' : 'fa',
        theme: 'dark',
        defaultModel: resolveActiveModelId(
          typeof legacy.defaultModel === 'string' && legacy.defaultModel.length > 0
            ? legacy.defaultModel
            : DEFAULT_MODEL_ID
        ),
        customPrompt: typeof legacy.customPrompt === 'string' ? legacy.customPrompt : '',
        fastMode: typeof legacy.fastMode === 'boolean' ? legacy.fastMode : true,
        autoSpeak: typeof legacy.autoSpeak === 'boolean' ? legacy.autoSpeak : false,
      };
    }

    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyDocumentAppearance(settings: AppSettings): void {
  const root = document.documentElement;
  if (settings.theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.lang = settings.lang;
  root.dir = settings.lang === 'fa' ? 'rtl' : 'ltr';
}

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (c): c is Conversation =>
          Boolean(c) &&
          typeof c.id === 'string' &&
          typeof c.title === 'string' &&
          Array.isArray(c.messages)
      )
      .map((c) => ({
        ...c,
        model: resolveActiveModelId(c.model),
      }));
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch {
    // If embedded image data exceeds localStorage quota, keep text history and trim oldest image payloads
    try {
      const trimmed = conversations.map((conv, cIdx) => ({
        ...conv,
        messages: conv.messages.map((msg, mIdx) => {
          const isRecent = cIdx === 0 && mIdx >= conv.messages.length - 4;
          if (!msg.images || isRecent) return msg;
          return {
            ...msg,
            images: undefined,
          };
        }),
      }));
      localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore unrecoverable storage quota errors
    }
  }
}

export function createConversation(
  mode: WorkspaceMode,
  model: string,
  lang: AppLang
): Conversation {
  return {
    id: crypto.randomUUID(),
    title: lang === 'fa' ? 'گفتگوی جدید' : 'New Conversation',
    mode,
    model,
    updatedAt: Date.now(),
    messages: [],
  };
}

export function exportConversationsJson(conversations: Conversation[]): string {
  return JSON.stringify(
    {
      app: 'Urmia AI',
      version: 1,
      exportedAt: new Date().toISOString(),
      conversations,
    },
    null,
    2
  );
}

export function parseImportedConversations(rawText: string): Conversation[] | null {
  try {
    const parsed = JSON.parse(rawText) as { conversations?: unknown } | unknown[];
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray(parsed.conversations)
        ? parsed.conversations
        : null;
    if (!list) return null;

    const valid = list.filter(
      (item): item is Conversation =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as Conversation).id === 'string' &&
        typeof (item as Conversation).title === 'string' &&
        Array.isArray((item as Conversation).messages)
    );
    return valid;
  } catch {
    return null;
  }
}
