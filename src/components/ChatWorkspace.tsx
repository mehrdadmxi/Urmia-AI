import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  ArrowUp,
  AudioLines,
  Check,
  ChevronDown,
  Code2,
  Copy,
  FileText,
  Globe,
  ImagePlus,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Paperclip,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Square,
  Sun,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  hasNativeSpeechRecognition,
  speakText,
  startVoiceListening,
  stopSpeaking,
  type VoiceListenHandle,
} from '../lib/voice';
import type { CopyBundle } from '../lib/i18n';
import {
  CLOUDFLARE_MODELS,
  type AppLang,
  type AppTheme,
  type WorkspaceMode,
} from '../lib/models';
import type { AttachedDocument, AttachedImage, Conversation } from '../lib/storage';
import { MarkdownRenderer } from './MarkdownRenderer';
import { UrmiaLogo } from './UrmiaLogo';

interface ChatWorkspaceProps {
  conversation: Conversation;
  lang: AppLang;
  theme: AppTheme;
  fastMode: boolean;
  autoSpeak: boolean;
  runtimeLabel: string;
  isStreaming: boolean;
  attachedDocs: AttachedDocument[];
  attachedImages: AttachedImage[];
  attachmentError: string | null;
  copy: CopyBundle;
  onToggleSidebar: () => void;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onToggleFastMode: () => void;
  onToggleAutoSpeak: () => void;
  onOpenVoiceCall: () => void;
  onOpenSettings: () => void;
  onModeChange: (mode: WorkspaceMode) => void;
  onModelChange: (modelId: string) => void;
  onAttachFiles: (files: FileList | File[]) => void;
  onRemoveDoc: (id: string) => void;
  onRemoveImage: (id: string) => void;
  onDismissAttachmentError: () => void;
  onSendMessage: (text: string) => void;
  onStopStreaming: () => void;
  onRegenerateLast: () => void;
}

export function ChatWorkspace({
  conversation,
  lang,
  theme,
  fastMode,
  autoSpeak,
  runtimeLabel,
  isStreaming,
  attachedDocs,
  attachedImages,
  attachmentError,
  copy,
  onToggleSidebar,
  onToggleLang,
  onToggleTheme,
  onToggleFastMode,
  onToggleAutoSpeak,
  onOpenVoiceCall,
  onOpenSettings,
  onModeChange,
  onModelChange,
  onAttachFiles,
  onRemoveDoc,
  onRemoveImage,
  onDismissAttachmentError,
  onSendMessage,
  onStopStreaming,
  onRegenerateLast,
}: ChatWorkspaceProps) {
  const [input, setInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [isDictating, setIsDictating] = useState(false);
  const [dictationInterim, setDictationInterim] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const dictationRef = useRef<VoiceListenHandle | null>(null);
  const mobileDrawerRef = useRef<HTMLDivElement>(null);

  const lastMessageContent =
    conversation.messages[conversation.messages.length - 1]?.content ?? '';

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: isStreaming ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [conversation.messages.length, isStreaming, lastMessageContent]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    const minHeight = window.innerWidth < 640 ? 38 : 48;
    const maxHeight = window.innerWidth < 640 ? 140 : 185;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, minHeight), maxHeight)}px`;
  }, [input]);

  const handleSubmit = () => {
    if (isDictating) {
      dictationRef.current?.stop();
      dictationRef.current = null;
      setIsDictating(false);
      setDictationInterim('');
    }
    const combined = `${input} ${dictationInterim}`.trim();
    if (!combined && attachedDocs.length === 0 && attachedImages.length === 0) return;
    if (isStreaming) return;
    const defaultPrompt =
      attachedImages.length > 0 && attachedDocs.length === 0
        ? lang === 'fa'
          ? 'لطفاً این تصویر را با جزئیات بررسی و تحلیل کن.'
          : 'Please inspect and analyze this image in detail.'
        : lang === 'fa'
          ? 'لطفاً فایل‌های پیوست‌شده را تحلیل و خلاصه‌سازی کن.'
          : 'Please analyze and summarize the attached files.';
    onSendMessage(combined || defaultPrompt);
    setInput('');
    setDictationInterim('');
  };

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (
        mobileDrawerRef.current &&
        !mobileDrawerRef.current.contains(event.target as Node)
      ) {
        setMobileDrawerOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
    };
  }, [mobileDrawerOpen]);

  useEffect(() => {
    return () => {
      dictationRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const handleToggleDictation = async () => {
    setVoiceError(null);
    if (isDictating) {
      dictationRef.current?.stop();
      dictationRef.current = null;
      setIsDictating(false);
      setDictationInterim('');
      return;
    }

    stopSpeaking();
    setSpeakingMessageId(null);
    setIsDictating(true);
    setDictationInterim('');

    try {
      const handle = await startVoiceListening({
        lang,
        continuous: hasNativeSpeechRecognition(),
        onInterim: (interim) => {
          setDictationInterim(interim);
        },
        onFinal: (finalText) => {
          setDictationInterim('');
          setInput((prev) => (prev ? `${prev} ${finalText}` : finalText));
        },
        onError: (code) => {
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            setVoiceError(copy.voiceMicError);
          }
          setIsDictating(false);
          setDictationInterim('');
        },
        onEnd: () => {
          setIsDictating(false);
          setDictationInterim('');
          dictationRef.current = null;
        },
      });
      dictationRef.current = handle;
    } catch {
      setVoiceError(copy.voiceMicError);
      setIsDictating(false);
      setDictationInterim('');
    }
  };

  const handleToggleSpeakMessage = (id: string, text: string) => {
    if (speakingMessageId === id) {
      stopSpeaking();
      setSpeakingMessageId(null);
      return;
    }
    void speakText(text, lang, {
      onStart: () => setSpeakingMessageId(id),
      onEnd: () =>
        setSpeakingMessageId((current) => (current === id ? null : current)),
    });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.clipboardData?.items ?? []);
    const pastedImages: File[] = [];
    for (const item of items) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) pastedImages.push(file);
      }
    }
    if (pastedImages.length > 0) {
      e.preventDefault();
      onAttachFiles(pastedImages);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAttachFiles(e.dataTransfer.files);
    }
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessageId(id);
      window.setTimeout(() => setCopiedMessageId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const formatTimestamp = (ts: number) => {
    try {
      return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  };

  const formatNumber = (n: number) => {
    try {
      return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US').format(n);
    } catch {
      return String(n);
    }
  };

  const modeTabs: Array<{
    id: WorkspaceMode;
    label: string;
    Icon: typeof MessageSquare;
  }> = [
    { id: 'general', label: copy.modes.general.label, Icon: MessageSquare },
    { id: 'coding', label: copy.modes.coding.label, Icon: Code2 },
    { id: 'document', label: copy.modes.document.label, Icon: FileText },
  ];

  const activeModeTab =
    modeTabs.find((t) => t.id === conversation.mode) ?? modeTabs[0];
  const ActiveModeIcon = activeModeTab.Icon;
  const activeModelMeta =
    CLOUDFLARE_MODELS.find((m) => m.id === conversation.model) ??
    CLOUDFLARE_MODELS[0];

  return (
    <div
      className="relative flex h-full min-w-0 flex-1 flex-col bg-transparent"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setIsDragging(false);
        }
      }}
      onDrop={handleDrop}
    >
      {/* Drag-and-drop overlay */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-slate-950/30 backdrop-blur-[1px]">
          <div className="rounded-xl border border-blue-500 bg-white dark:bg-slate-900 px-6 py-4 text-sm font-medium text-slate-900 dark:text-slate-100">
            {copy.dropHint}
          </div>
        </div>
      )}

      {/* Top Workspace Bar */}
      <header className="glass-ultra pointer-events-auto flex items-center justify-between gap-4 border-b px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={copy.sidebarToggle}
            className="glass-3d-btn lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
          >
            <Menu className="h-4 w-4" />
          </button>

          <UrmiaLogo size={34} className="lg:hidden" />

          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-slate-950 dark:text-white">
              {conversation.title}
            </h1>
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span className="truncate">{runtimeLabel}</span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline truncate">
                {copy.modes[conversation.mode].label}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="glass-3d-btn inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-slate-900 dark:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Globe className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" />
            <span>{lang === 'fa' ? 'EN' : 'فارسی'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={copy.themeLabel}
            title={theme === 'dark' ? copy.themeLight : copy.themeDark}
            className="glass-3d-btn inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-900 dark:text-slate-100 cursor-pointer shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={copy.settings}
            title={copy.settings}
            className="glass-3d-btn inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-slate-900 dark:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Settings className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{copy.settings}</span>
          </button>
        </div>
      </header>

      {/* Workspace Mode & Cloudflare Model Toolbar (Collapsible sleek drawer on mobile) */}
      <div
        data-pixel-block="true"
        className="glass-ultra pointer-events-auto border-b px-3 py-1.5 sm:px-6 sm:py-2"
      >
        {/* Mobile Compact Collapsible Drawer Bar */}
        <div ref={mobileDrawerRef} className="sm:hidden">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen((v) => !v)}
            aria-expanded={mobileDrawerOpen}
            className="glass-ultra-control flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs cursor-pointer"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md glass-3d-primary text-white shrink-0">
                <ActiveModeIcon className="h-3 w-3" />
              </span>
              <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                {activeModelMeta.label}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  mobileDrawerOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          <div
            className={`grid transition-all duration-200 ease-out ${
              mobileDrawerOpen
                ? 'grid-rows-[1fr] opacity-100 pt-2'
                : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden space-y-2">
              <div className="glass-ultra-control grid grid-cols-3 gap-1 rounded-xl p-1">
                {modeTabs.map(({ id, label, Icon }) => {
                  const active = conversation.mode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        onModeChange(id);
                        setMobileDrawerOpen(false);
                      }}
                      title={label}
                      aria-label={label}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'glass-3d-primary text-white'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  );
                })}
              </div>

              <select
                aria-label={copy.modelLabel}
                value={conversation.model}
                onChange={(e) => {
                  onModelChange(e.target.value);
                  setMobileDrawerOpen(false);
                }}
                className="glass-ultra-control h-9 w-full rounded-xl px-2.5 text-xs font-semibold text-slate-950 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
              >
                {CLOUDFLARE_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} ({m.contextLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Tablet & Desktop Compact Single-Line Toolbar */}
        <div className="hidden sm:flex mx-auto max-w-4xl items-center justify-between gap-3">
          <div className="glass-ultra-control flex items-center gap-1 rounded-xl p-1 shrink-0">
            {modeTabs.map(({ id, label, Icon }) => {
              const active = conversation.mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onModeChange(id)}
                  title={label}
                  aria-label={label}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'glass-3d-primary text-white'
                      : 'text-slate-800 dark:text-slate-100 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <label
              htmlFor="cf-model-select"
              className="hidden md:inline text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              {copy.modelLabel}:
            </label>
            <select
              id="cf-model-select"
              value={conversation.model}
              onChange={(e) => onModelChange(e.target.value)}
              className="glass-ultra-control h-9 max-w-[220px] md:max-w-[260px] rounded-xl px-2.5 text-xs font-semibold text-slate-950 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
            >
              {CLOUDFLARE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.contextLabel})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Message Scroll Viewport */}
      <div
        className={`flex-1 overflow-y-auto px-4 py-6 sm:px-6 ${
          conversation.messages.length === 0
            ? 'pointer-events-none'
            : 'pointer-events-auto'
        }`}
      >
        <div className="mx-auto max-w-3xl">
          {conversation.messages.length === 0 ? (
            <>
              <div className="flex sm:hidden min-h-[38vh] items-center justify-center">
                <UrmiaLogo size={56} className="opacity-90" />
              </div>

              <div className="hidden sm:block py-8 sm:py-14 space-y-8">
                <div className="glass-3d-card mx-auto max-w-xl space-y-3 rounded-2xl px-6 py-6 text-center">
                  <div className="flex justify-center">
                    <UrmiaLogo size={52} />
                  </div>
                  <h2 className="font-pixel text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white [text-wrap:balance]">
                    {copy.emptyTitle}
                  </h2>
                  <p className="mx-auto max-w-xl text-sm sm:text-[15px] leading-relaxed text-slate-800 dark:text-slate-200">
                    {copy.emptySubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  {copy.quickPrompts.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        onModeChange(item.mode);
                        onSendMessage(item.prompt);
                      }}
                      className="glass-3d-card pointer-events-auto flex flex-col justify-between rounded-2xl p-4 text-start transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                    >
                      <div className="relative z-10 space-y-1.5">
                        <div className="font-pixel text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                          {copy.modes[item.mode].label}
                        </div>
                        <div className="text-sm font-semibold text-slate-950 dark:text-white">
                          {item.title}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 line-clamp-3">
                          {item.prompt}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-6">
              {conversation.messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const isLastAssistant =
                  !isUser && idx === conversation.messages.length - 1;
                const isLiveStreaming = isLastAssistant && isStreaming;
                const aiVariantIdx =
                  conversation.messages
                    .slice(0, idx + 1)
                    .filter((m) => m.role === 'assistant').length % 4;
                const aiVariantClass = isLiveStreaming
                  ? 'glass-3d-ai glass-3d-ai-live'
                  : `glass-3d-ai glass-3d-ai-${aiVariantIdx}`;

                return (
                  <article
                    key={msg.id}
                    className={`rounded-2xl px-4 py-4 sm:px-5 ${
                      msg.error
                        ? 'border border-red-300 dark:border-red-800/70 bg-red-50/90 dark:bg-red-950/60 backdrop-blur-xl shadow-lg'
                        : isUser
                          ? 'glass-3d-card'
                          : aiVariantClass
                    }`}
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2 text-xs text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap">
                        {!isUser && !msg.error && (
                          <span
                            aria-hidden="true"
                            className={`h-2.5 w-2.5 rounded-[3px] shrink-0 ${
                              isLiveStreaming
                                ? 'bg-blue-600 dark:bg-cyan-400 animate-pulse shadow-[0_0_10px_rgba(37,99,235,0.85)]'
                                : 'bg-blue-600/85 dark:bg-blue-400/90 shadow-[0_1px_4px_rgba(37,99,235,0.45)]'
                            }`}
                          />
                        )}
                        <span className="truncate font-semibold text-slate-950 dark:text-white">
                          {isUser ? copy.you : copy.assistant}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{formatTimestamp(msg.createdAt)}</span>
                      </div>

                      {msg.content && (
                        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                          {!isUser && !msg.error && (
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleSpeakMessage(msg.id, msg.content)
                              }
                              title={
                                speakingMessageId === msg.id
                                  ? copy.voiceStopListen
                                  : copy.voiceListen
                              }
                              aria-label={
                                speakingMessageId === msg.id
                                  ? copy.voiceStopListen
                                  : copy.voiceListen
                              }
                              className={`inline-flex items-center gap-1 rounded px-1.5 sm:px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                speakingMessageId === msg.id
                                  ? 'bg-blue-600/15 text-blue-700 dark:bg-blue-400/20 dark:text-blue-300'
                                  : 'text-slate-700 hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
                              }`}
                            >
                              {speakingMessageId === msg.id ? (
                                <>
                                  <VolumeX className="h-3.5 w-3.5" />
                                  <span className="hidden sm:inline">{copy.voiceStopListen}</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="h-3.5 w-3.5" />
                                  <span className="hidden sm:inline">{copy.voiceListen}</span>
                                </>
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                            title={copiedMessageId === msg.id ? copy.copied : copy.copy}
                            aria-label={copiedMessageId === msg.id ? copy.copied : copy.copy}
                            className="inline-flex items-center gap-1 rounded px-1.5 sm:px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors cursor-pointer"
                          >
                            {copiedMessageId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span className="hidden sm:inline">{copy.copied}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">{copy.copy}</span>
                              </>
                            )}
                          </button>

                          {isLastAssistant && !isStreaming && (
                            <button
                              type="button"
                              onClick={onRegenerateLast}
                              title={msg.error ? copy.retry : copy.regenerate}
                              aria-label={msg.error ? copy.retry : copy.regenerate}
                              className="inline-flex items-center gap-1 rounded px-1.5 sm:px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">
                                {msg.error ? copy.retry : copy.regenerate}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {msg.images && msg.images.length > 0 && (
                      <div className="mb-3 flex flex-wrap gap-2.5">
                        {msg.images.map((img, iIdx) => (
                          <button
                            key={iIdx}
                            type="button"
                            onClick={() =>
                              setLightboxImage({ src: img.dataUrl, alt: img.name })
                            }
                            className="group relative overflow-hidden rounded-xl border border-slate-900/15 dark:border-white/15 bg-black/15 cursor-pointer"
                          >
                            <img
                              src={img.dataUrl}
                              alt={img.name}
                              className="max-h-52 max-w-[240px] object-cover transition-transform duration-150 group-hover:scale-[1.02]"
                            />
                          </button>
                        ))}
                      </div>
                    )}

                    {msg.documents && msg.documents.length > 0 && (
                      <div className="mb-3 flex flex-wrap gap-2 text-xs text-slate-700 dark:text-slate-200">
                        {msg.documents.map((doc, dIdx) => (
                          <div
                            key={dIdx}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-900/10 dark:border-white/15 bg-white/80 dark:bg-white/8 px-2.5 py-1 tabular-nums"
                          >
                            <FileText className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                            <span className="max-w-[180px] truncate font-medium">
                              {doc.name}
                            </span>
                            <span aria-hidden="true" className="text-slate-500 dark:text-slate-400">
                              ·
                            </span>
                            <span className="text-slate-600 dark:text-slate-300">
                              {formatNumber(doc.charCount)} {copy.charsCount}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.error ? (
                      <div className="flex items-start gap-2.5 text-sm text-red-800 dark:text-red-200">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <div className="space-y-1">
                          <div className="font-semibold">{copy.errorTitle}</div>
                          <p className="leading-relaxed">{msg.content}</p>
                        </div>
                      </div>
                    ) : isUser ? (
                      <div className="whitespace-pre-wrap text-[15px] leading-7 text-slate-950 dark:text-slate-50">
                        {msg.content}
                      </div>
                    ) : msg.content ? (
                      <MarkdownRenderer
                        content={msg.content}
                        copyLabel={copy.copy}
                        copiedLabel={copy.copied}
                      />
                    ) : (
                      <div className="text-sm text-slate-600 dark:text-slate-300">
                        {copy.thinking}
                      </div>
                    )}
                  </article>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
      </div>

      {/* Compact Responsive Floating 3D Glossy Composer Dock */}
      <div className="pointer-events-none px-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 sm:px-6 sm:pb-4">
        <div
          data-pixel-block="true"
          className="glass-3d-composer pointer-events-auto mx-auto max-w-3xl rounded-2xl sm:rounded-3xl p-2 sm:p-3 space-y-1.5 sm:space-y-2"
        >
          {(attachmentError || voiceError) && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/95 dark:bg-amber-950/70 px-3 py-1.5 text-xs text-amber-900 dark:text-amber-200">
              <span>{voiceError ?? attachmentError}</span>
              <button
                type="button"
                onClick={() => {
                  setVoiceError(null);
                  onDismissAttachmentError();
                }}
                className="rounded p-1 hover:bg-amber-200/50 dark:hover:bg-amber-900/50 cursor-pointer"
                aria-label={copy.close}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {(attachedImages.length > 0 || attachedDocs.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {attachedImages.map((img) => (
                <div
                  key={img.id}
                  className="glass-3d-btn relative inline-flex items-center gap-1.5 sm:gap-2 rounded-xl p-1 sm:p-1.5 pe-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <img
                    src={img.dataUrl}
                    alt={img.name}
                    className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg object-cover border border-slate-900/10 dark:border-white/15 shrink-0"
                  />
                  <span className="max-w-[90px] sm:max-w-[120px] truncate font-medium">
                    {img.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveImage(img.id)}
                    aria-label={copy.removeImage}
                    className="rounded p-0.5 text-slate-600 hover:text-red-700 dark:text-slate-300 dark:hover:text-red-400 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {attachedDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="glass-3d-btn inline-flex items-center gap-1.5 rounded-xl px-2 py-1 sm:px-2.5 sm:py-1.5 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                >
                  <FileText className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="max-w-[120px] sm:max-w-[160px] truncate font-medium">
                    {doc.name}
                  </span>
                  <span className="hidden sm:inline text-slate-600 dark:text-slate-300">
                    {formatNumber(doc.content.length)} {copy.charsCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveDoc(doc.id)}
                    aria-label={copy.removeDoc}
                    className="rounded p-0.5 text-slate-600 hover:text-red-700 dark:text-slate-300 dark:hover:text-red-400 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* High-contrast recessed input well */}
          <div className="glass-3d-composer-well flex flex-col gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl p-1.5 sm:p-2.5">
            <textarea
              ref={textareaRef}
              rows={1}
              value={dictationInterim ? `${input} ${dictationInterim}`.trimStart() : input}
              onChange={(e) => {
                setDictationInterim('');
                setInput(e.target.value);
              }}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={copy.modes[conversation.mode].placeholder}
              className="max-h-[140px] sm:max-h-[185px] min-h-[38px] sm:min-h-[48px] w-full resize-none bg-transparent px-1.5 py-1 text-sm sm:text-[15px] font-medium leading-6 text-slate-950 dark:text-white placeholder:text-slate-600 dark:placeholder:text-slate-300/80 focus:outline-none"
            />

            <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-900/10 dark:border-white/10">
              <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".png,.jpg,.jpeg,.webp,.gif,.txt,.md,.markdown,.csv,.tsv,.json,.jsonl,.pdf,.ts,.tsx,.js,.jsx,.py,.html,.css,.sql,.yml,.yaml,.toml,.xml,.log"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      onAttachFiles(e.target.files);
                    }
                    e.target.value = '';
                  }}
                />

                <input
                  ref={imageInputRef}
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      onAttachFiles(e.target.files);
                    }
                    e.target.value = '';
                  }}
                />

                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  title={copy.attachImage}
                  aria-label={copy.attachImage}
                  className="glass-3d-btn inline-flex h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-lg sm:rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ImagePlus className="h-4 w-4 text-lime-600 dark:text-lime-400" />
                  <span className="hidden md:inline">{copy.attachImage}</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={copy.attachFiles}
                  aria-label={copy.attachFiles}
                  className="glass-3d-btn inline-flex h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-lg sm:rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Paperclip className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span className="hidden lg:inline">{copy.attachShort}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleToggleDictation()}
                  title={isDictating ? copy.voiceInputStop : copy.voiceInputStart}
                  aria-label={isDictating ? copy.voiceInputStop : copy.voiceInputStart}
                  aria-pressed={isDictating}
                  className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl transition-all cursor-pointer shrink-0 ${
                    isDictating
                      ? 'bg-red-600 hover:bg-red-700 text-white shadow-[0_0_16px_rgba(220,38,38,0.55)] animate-pulse'
                      : 'glass-3d-btn text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {isDictating ? (
                    <MicOff className="h-4 w-4" />
                  ) : (
                    <Mic className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isDictating) {
                      dictationRef.current?.abort();
                      setIsDictating(false);
                      setDictationInterim('');
                    }
                    onOpenVoiceCall();
                  }}
                  title={copy.voiceCallTitle}
                  aria-label={copy.voiceCallTitle}
                  className="glass-3d-btn inline-flex h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-lg sm:rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <AudioLines className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                  <span className="font-pixel hidden md:inline">{copy.voiceCallButton}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleAutoSpeak}
                  aria-pressed={autoSpeak}
                  title={copy.voiceAutoRead}
                  aria-label={copy.voiceAutoRead}
                  className={`inline-flex h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1 rounded-lg sm:rounded-xl text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    autoSpeak
                      ? 'glass-3d-primary text-white'
                      : 'glass-3d-btn text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {autoSpeak ? (
                    <Volume2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="hidden lg:inline">{copy.voiceAutoRead}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleFastMode}
                  aria-pressed={fastMode}
                  title={fastMode ? copy.speedFast : copy.speedDeep}
                  aria-label={fastMode ? copy.speedFast : copy.speedDeep}
                  className={`inline-flex h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1 rounded-lg sm:rounded-xl text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    fastMode
                      ? 'glass-3d-primary text-white'
                      : 'glass-3d-btn text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden md:inline">
                    {fastMode ? copy.speedFast : copy.speedDeep}
                  </span>
                </button>
              </div>

              {isStreaming ? (
                <button
                  type="button"
                  onClick={onStopStreaming}
                  aria-label={copy.stop}
                  className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-lg sm:rounded-xl bg-red-600 hover:bg-red-700 px-3 sm:px-4 text-xs font-semibold text-white shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span className="font-pixel">{copy.stop}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={
                    !input.trim() &&
                    !dictationInterim.trim() &&
                    attachedDocs.length === 0 &&
                    attachedImages.length === 0
                  }
                  aria-label={copy.send}
                  className="glass-3d-primary inline-flex h-8 sm:h-9 items-center gap-1.5 sm:gap-2 rounded-lg sm:rounded-xl disabled:opacity-45 disabled:shadow-none px-3 sm:px-4 text-xs sm:text-sm font-semibold text-white cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <ArrowUp className="h-4 w-4" />
                  <span className="font-pixel">{copy.send}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="glass-3d-card relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label={copy.close}
              className="glass-3d-btn absolute top-3 end-3 z-10 rounded-xl p-1.5 text-slate-900 dark:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.alt}
              className="max-h-[82vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
