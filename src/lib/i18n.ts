import type { AppLang, WorkspaceMode } from './models';

export interface CopyBundle {
  brandName: string;
  newChat: string;
  searchChats: string;
  noChatsYet: string;
  noSearchResults: string;
  today: string;
  earlier: string;
  deleteChat: string;
  clearAllChats: string;
  confirmClearAll: string;
  cancel: string;
  confirm: string;
  exportHistory: string;
  importHistory: string;
  importSuccess: string;
  importError: string;
  deployGuide: string;
  settings: string;
  languageLabel: string;
  themeLabel: string;
  themeLight: string;
  themeDark: string;
  modes: Record<
    WorkspaceMode,
    {
      label: string;
      shortDesc: string;
      placeholder: string;
    }
  >;
  emptyTitle: string;
  emptySubtitle: string;
  quickPrompts: Array<{
    mode: WorkspaceMode;
    title: string;
    prompt: string;
  }>;
  modelLabel: string;
  modelPreviewHint: string;
  attachFiles: string;
  attachImage: string;
  dropHint: string;
  attachedDocs: string;
  removeDoc: string;
  removeImage: string;
  fileTooLarge: string;
  unsupportedFile: string;
  pdfReadError: string;
  imageReadError: string;
  visionAutoSwitched: string;
  send: string;
  stop: string;
  copy: string;
  copied: string;
  regenerate: string;
  retry: string;
  you: string;
  assistant: string;
  thinking: string;
  charsCount: string;
  errorTitle: string;
  inputHint: string;
  settingsTitle: string;
  settingsDesc: string;
  customPromptLabel: string;
  customPromptPlaceholder: string;
  defaultModelLabel: string;
  saveSettings: string;
  savedToast: string;
  deployTitle: string;
  deploySubtitle: string;
  deploySteps: Array<{
    title: string;
    body: string;
    code?: string;
  }>;
  close: string;
  sidebarToggle: string;
  runtimePreviewLabel: string;
  runtimeCloudflareLabel: string;
  composerTitle: string;
  attachShort: string;
  speedFast: string;
  speedDeep: string;
  voiceInputStart: string;
  voiceInputStop: string;
  voiceCallTitle: string;
  voiceCallButton: string;
  voiceCallListening: string;
  voiceCallThinking: string;
  voiceCallSpeaking: string;
  voiceCallPaused: string;
  voiceCallSendNow: string;
  voiceCallResume: string;
  voiceCallPause: string;
  voiceCallEnd: string;
  voiceCallHint: string;
  voiceMicError: string;
  voiceListen: string;
  voiceStopListen: string;
  voiceAutoRead: string;
}

export const COPY: Record<AppLang, CopyBundle> = {
  fa: {
    brandName: 'Urmia AI',
    newChat: 'گفتگوی جدید',
    searchChats: 'جستجو در گفتگوها...',
    noChatsYet: 'هنوز گفتگویی ذخیره نشده است.',
    noSearchResults: 'گفتگویی با این عبارت پیدا نشد.',
    today: 'امروز',
    earlier: 'گذشته',
    deleteChat: 'حذف گفتگو',
    clearAllChats: 'پاک کردن همه',
    confirmClearAll: 'همه گفتگوهای ذخیره‌شده حذف شوند؟',
    cancel: 'انصراف',
    confirm: 'تایید حذف',
    exportHistory: 'خروجی JSON',
    importHistory: 'ورودی JSON',
    importSuccess: 'تاریخچه گفتگوها با موفقیت بازیابی شد.',
    importError: 'فایل انتخاب‌شده ساختار معتبری ندارد.',
    deployGuide: 'راهنمای گیت‌هاب و کلودفلر',
    settings: 'تنظیمات',
    languageLabel: 'زبان',
    themeLabel: 'پوسته',
    themeLight: 'روشن',
    themeDark: 'تیره',
    modes: {
      general: {
        label: 'چت عمومی',
        shortDesc: 'پاسخ‌گویی، ایده‌پردازی، خلاصه‌سازی و ترجمه دقیق',
        placeholder: 'پیام یا سوال خود را بنویسید...',
      },
      coding: {
        label: 'کدنویسی',
        shortDesc: 'طراحی معماری، دیباگ، بازنویسی و تولید کد تمیز',
        placeholder: 'مسئله برنامه‌نویسی، کد یا خطای خود را بنویسید...',
      },
      document: {
        label: 'تحلیل اسناد',
        shortDesc: 'بررسی فایل‌های متنی، PDF، کد، CSV و گزارش‌های فنی',
        placeholder: 'فایل را پیوست کنید و سوال خود درباره سند را بپرسید...',
      },
    },
    emptyTitle: 'دستیار هوش مصنوعی شخصی شما',
    emptySubtitle:
      'دستیار شخصی چندکاره برای گفتگو، کدنویسی، مکالمه صوتی و تحلیل اسناد با تاریخچه محلی در مرورگر شما.',
    quickPrompts: [
      {
        mode: 'coding',
        title: 'نوشتن Worker کلودفلر',
        prompt:
          'یک نمونه تمیز Cloudflare Worker با TypeScript بنویس که درخواست POST را اعتبارسنجی کند و پاسخ JSON برگرداند.',
      },
      {
        mode: 'document',
        title: 'ساختاردهی و تحلیل متن',
        prompt:
          'یک چک‌لیست عملی برای تحلیل اسناد فنی و استخراج ریسک‌ها و اقدامات کلیدی پیشنهاد بده.',
      },
      {
        mode: 'general',
        title: 'مقایسه مدل‌های متن‌باز',
        prompt:
          'تفاوت کاربردی بین Llama 3.3 70B، Qwen 2.5 Coder 32B و DeepSeek R1 را برای پروژه‌های شخصی توضیح بده.',
      },
    ],
    modelLabel: 'مدل کلودفلر',
    modelPreviewHint:
      'مدل انتخاب‌شده در استقرار کلودفلر استفاده می‌شود؛ در این پیش‌نمایش زنده پاسخ‌ها از سرور محلی تامین می‌گردد.',
    attachFiles: 'پیوست تصویر، سند یا کد',
    attachImage: 'تحلیل تصویر',
    dropHint: 'فایل یا تصویر را اینجا رها کنید (PNG, JPG, WEBP, PDF, TXT, Code)',
    attachedDocs: 'اسناد پیوست‌شده',
    removeDoc: 'حذف پیوست',
    removeImage: 'حذف تصویر',
    fileTooLarge: 'حجم سند حداکثر ۴ مگابایت و تصویر حداکثر ۱۰ مگابایت است.',
    unsupportedFile: 'فرمت این فایل پشتیبانی نمی‌شود.',
    pdfReadError: 'خواندن متن از فایل PDF انجام نشد.',
    imageReadError: 'خواندن یا پردازش این تصویر انجام نشد.',
    visionAutoSwitched: 'برای تحلیل تصویر، مدل به Gemma 4 Vision تغییر یافت (می‌توانید Moondream 3.1 را هم انتخاب کنید).',
    send: 'ارسال',
    stop: 'توقف',
    copy: 'کپی',
    copied: 'کپی شد',
    regenerate: 'تولید مجدد',
    retry: 'تلاش مجدد',
    you: 'شما',
    assistant: 'Urmia AI',
    thinking: 'در حال پردازش پاسخ...',
    charsCount: 'کاراکتر',
    errorTitle: 'خطا در دریافت پاسخ',
    inputHint: 'Enter برای ارسال، Shift + Enter برای خط جدید',
    settingsTitle: 'تنظیمات دستیار شخصی',
    settingsDesc:
      'تنظیمات به‌صورت محلی در مرورگر شما نگهداری می‌شوند و نیازی به حساب کاربری یا دیتابیس ندارند.',
    customPromptLabel: 'دستورالعمل سیستمی اختصاصی (System Prompt)',
    customPromptPlaceholder:
      'مثلاً: همیشه پاسخ‌ها را خلاصه، دقیق و همراه با مثال عملی ارائه بده...',
    defaultModelLabel: 'مدل متن‌باز پیش‌فرض در Cloudflare Workers AI',
    saveSettings: 'ذخیره تنظیمات',
    savedToast: 'تنظیمات ذخیره شد.',
    deployTitle: 'انتشار در گیت‌هاب و دیپلوی روی کلودفلر',
    deploySubtitle:
      'این پروژه به‌صورت متن‌باز (MIT) و با فایل پیکربندی wrangler.toml و توابع Cloudflare Pages آماده اجراست.',
    deploySteps: [
      {
        title: '۱. ساخت مخزن در گیت‌هاب (GitHub Repository)',
        body: 'کد پروژه را در یک مخزن شخصی یا عمومی در گیت‌هاب خود Push کنید. فایل‌های wrangler.toml و functions/api/chat.ts از قبل آماده هستند.',
        code: 'git init\ngit add .\ngit commit -m "Initial commit: Urmia AI"\ngit branch -M main\ngit remote add origin https://github.com/USERNAME/urmia-ai.git\ngit push -u origin main',
      },
      {
        title: '۲. اتصال به Cloudflare Pages',
        body: 'در پنل Cloudflare به بخش Workers & Pages > Create > Pages > Connect to Git بروید، مخزن خود را انتخاب کنید و تنظیمات ساخت را مطابق زیر قرار دهید:',
        code: 'Build command: npm run build\nBuild output directory: dist',
      },
      {
        title: '۳. فعال‌سازی بایندینگ رایگان Workers AI',
        body: 'پس از اولین استقرار، در Cloudflare Pages وارد مسیر Settings > Bindings > Add > Workers AI شوید، نام متغیر (Variable name) را دقیقاً AI بگذارید و پروژه را دوباره دیپلوی کنید.',
        code: '[ai]\nbinding = "AI"',
      },
    ],
    close: 'بستن',
    sidebarToggle: 'منوی گفتگوها',
    runtimePreviewLabel: 'پیش‌نمایش زنده',
    runtimeCloudflareLabel: 'کلودفلر Workers AI',
    composerTitle: 'ارسال پیام یا سوال به هوش مصنوعی',
    attachShort: 'پیوست فایل',
    speedFast: 'پاسخ فوق‌سریع',
    speedDeep: 'تحلیل عمیق',
    voiceInputStart: 'ورودی صوتی (میکروفون)',
    voiceInputStop: 'توقف ضبط صدا',
    voiceCallTitle: 'گفتگوی صوتی زنده با Urmia AI',
    voiceCallButton: 'مکالمه صوتی',
    voiceCallListening: 'در حال گوش دادن به صدای شما...',
    voiceCallThinking: 'در حال پردازش پاسخ...',
    voiceCallSpeaking: 'Urmia AI در حال پاسخ‌گویی صوتی...',
    voiceCallPaused: 'میکروفون متوقف است',
    voiceCallSendNow: 'ارسال صحبت',
    voiceCallResume: 'شروع مجدد گوش دادن',
    voiceCallPause: 'توقف میکروفون',
    voiceCallEnd: 'پایان مکالمه',
    voiceCallHint: 'صحبت کنید؛ پس از مکث، پیام شما به‌صورت خودکار ارسال و پاسخ به شکل صوتی خوانده می‌شود.',
    voiceMicError: 'دسترسی به میکروفون برقرار نشد. مجوز میکروفون مرورگر را بررسی کنید.',
    voiceListen: 'پخش صوتی',
    voiceStopListen: 'توقف صدا',
    voiceAutoRead: 'پخش خودکار صدا',
  },
  en: {
    brandName: 'Urmia AI',
    newChat: 'New Chat',
    searchChats: 'Search conversations...',
    noChatsYet: 'No saved conversations yet.',
    noSearchResults: 'No matching conversations found.',
    today: 'Today',
    earlier: 'Earlier',
    deleteChat: 'Delete conversation',
    clearAllChats: 'Clear All',
    confirmClearAll: 'Delete all saved conversations?',
    cancel: 'Cancel',
    confirm: 'Delete',
    exportHistory: 'Export JSON',
    importHistory: 'Import JSON',
    importSuccess: 'Conversation history imported successfully.',
    importError: 'The selected file is not a valid backup.',
    deployGuide: 'GitHub & Cloudflare Guide',
    settings: 'Settings',
    languageLabel: 'Language',
    themeLabel: 'Theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    modes: {
      general: {
        label: 'General Chat',
        shortDesc: 'Reasoning, writing, translation, and everyday Q&A',
        placeholder: 'Ask anything...',
      },
      coding: {
        label: 'Coding',
        shortDesc: 'Architecture, debugging, refactoring, and clean snippets',
        placeholder: 'Describe a coding task, paste code, or share an error...',
      },
      document: {
        label: 'Document Analysis',
        shortDesc: 'Inspect text files, PDFs, codebases, CSV, and Markdown',
        placeholder: 'Attach files and ask questions about their contents...',
      },
    },
    emptyTitle: 'Your Personal Open-Source AI',
    emptySubtitle:
      'Your personal AI workspace for chat, coding, voice conversation, and document analysis with fast local browser storage.',
    quickPrompts: [
      {
        mode: 'coding',
        title: 'Write a Cloudflare Worker',
        prompt:
          'Write a clean TypeScript Cloudflare Worker that validates a POST JSON payload and returns structured error messages.',
      },
      {
        mode: 'document',
        title: 'Technical Document Checklist',
        prompt:
          'Suggest a practical checklist for reviewing technical specifications and extracting risks and action items.',
      },
      {
        mode: 'general',
        title: 'Compare Open-Weight Models',
        prompt:
          'Explain the practical strengths of Llama 3.3 70B, Qwen 2.5 Coder 32B, and DeepSeek R1 for personal workflows.',
      },
    ],
    modelLabel: 'Cloudflare Model',
    modelPreviewHint:
      'Selected model runs on Cloudflare Workers AI after deploy; live preview routes through the local server.',
    attachFiles: 'Attach image, document, or code',
    attachImage: 'Vision Image',
    dropHint: 'Drop images or files here (PNG, JPG, WEBP, PDF, TXT, Code)',
    attachedDocs: 'Attached Documents',
    removeDoc: 'Remove attachment',
    removeImage: 'Remove image',
    fileTooLarge: 'Documents must be under 4 MB and images under 10 MB.',
    unsupportedFile: 'This file format is not supported.',
    pdfReadError: 'Could not extract text from the PDF file.',
    imageReadError: 'Could not read or process this image.',
    visionAutoSwitched: 'Switched to Gemma 4 Vision for image analysis (Moondream 3.1 is also available).',
    send: 'Send',
    stop: 'Stop',
    copy: 'Copy',
    copied: 'Copied',
    regenerate: 'Regenerate',
    retry: 'Retry',
    you: 'You',
    assistant: 'Urmia AI',
    thinking: 'Generating response...',
    charsCount: 'chars',
    errorTitle: 'Response Error',
    inputHint: 'Enter to send, Shift + Enter for new line',
    settingsTitle: 'Personal Assistant Settings',
    settingsDesc:
      'Preferences and conversations stay locally in your browser with no external database required.',
    customPromptLabel: 'Custom System Instructions',
    customPromptPlaceholder:
      'e.g. Keep answers concise, include TypeScript types, and avoid unnecessary filler...',
    defaultModelLabel: 'Default Open-Source Model on Cloudflare Workers AI',
    saveSettings: 'Save Settings',
    savedToast: 'Settings saved.',
    deployTitle: 'Push to GitHub & Deploy on Cloudflare',
    deploySubtitle:
      'MIT licensed and pre-configured with wrangler.toml and Cloudflare Pages Functions.',
    deploySteps: [
      {
        title: '1. Push to a GitHub Repository',
        body: 'Create a repository on GitHub and push this codebase. Both wrangler.toml and functions/api/chat.ts are included.',
        code: 'git init\ngit add .\ngit commit -m "Initial commit: Urmia AI"\ngit branch -M main\ngit remote add origin https://github.com/USERNAME/urmia-ai.git\ngit push -u origin main',
      },
      {
        title: '2. Connect to Cloudflare Pages',
        body: 'In Cloudflare Dashboard open Workers & Pages > Create > Pages > Connect to Git, pick your repo, and use these build settings:',
        code: 'Build command: npm run build\nBuild output directory: dist',
      },
      {
        title: '3. Bind Free Cloudflare Workers AI',
        body: 'In your Pages project go to Settings > Bindings > Add > Workers AI, set Variable name to AI, and trigger a redeploy.',
        code: '[ai]\nbinding = "AI"',
      },
    ],
    close: 'Close',
    sidebarToggle: 'Toggle sidebar',
    runtimePreviewLabel: 'Live Preview',
    runtimeCloudflareLabel: 'Cloudflare Workers AI',
    composerTitle: 'Ask or write your message here',
    attachShort: 'Attach',
    speedFast: 'Ultra-Fast',
    speedDeep: 'Deep Mode',
    voiceInputStart: 'Voice dictation (Microphone)',
    voiceInputStop: 'Stop listening',
    voiceCallTitle: 'Live Voice Conversation with Urmia AI',
    voiceCallButton: 'Voice Talk',
    voiceCallListening: 'Listening to your voice...',
    voiceCallThinking: 'Generating reply...',
    voiceCallSpeaking: 'Urmia AI is speaking...',
    voiceCallPaused: 'Microphone paused',
    voiceCallSendNow: 'Send speech',
    voiceCallResume: 'Resume listening',
    voiceCallPause: 'Pause mic',
    voiceCallEnd: 'End Voice Chat',
    voiceCallHint: 'Speak naturally; your words are sent automatically and replies are spoken back aloud.',
    voiceMicError: 'Could not access the microphone. Check browser microphone permissions.',
    voiceListen: 'Listen',
    voiceStopListen: 'Stop',
    voiceAutoRead: 'Auto-speak',
  },
};
