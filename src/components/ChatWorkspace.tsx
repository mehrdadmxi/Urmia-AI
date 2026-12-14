import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Check,
  Code2,
  Copy,
  FileText,
  Globe,
  Menu,
  MessageSquare,
  Moon,
  Paperclip,
  RotateCcw,
  Settings,
  Square,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import type { CopyBundle } from '../lib/i18n';
import {
  CLOUDFLARE_MODELS,
  type AppLang,
  type AppTheme,
  type WorkspaceMode,
} from '../lib/models';
import type { AttachedDocument, Conversation } from '../lib/storage';
import { MarkdownRenderer } from './MarkdownRenderer';

interface ChatWorkspaceProps {
  conversation: Conversation;
  lang: AppLang;
  theme: AppTheme;
  fastMode: boolean;
  runtimeLabel: string;
  isStreaming: boolean;
  attachedDocs: AttachedDocument[];
  attachmentError: string | null;
  copy: CopyBundle;
  onToggleSidebar: () => void;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onToggleFastMode: () => void;
  onOpenSettings: () => void;
  onModeChange: (mode: WorkspaceMode) => void;
  onModelChange: (modelId: string) => void;
  onAttachFiles: (files: FileList | File[]) => void;
  onRemoveDoc: (id: string) => void;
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
  runtimeLabel,
  isStreaming,
  attachedDocs,
  attachmentError,
  copy,
  onToggleSidebar,
  onToggleLang,
  onToggleTheme,
  onToggleFastMode,
  onOpenSettings,
  onModeChange,
  onModelChange,
  onAttachFiles,
  onRemoveDoc,
  onDismissAttachmentError,
  onSendMessage,
  onStopStreaming,
  onRegenerateLast,
}: ChatWorkspaceProps) {
  const [input, setInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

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
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 56), 190)}px`;
  }, [input]);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed && attachedDocs.length === 0) return;
    if (isStreaming) return;
    onSendMessage(
      trimmed ||
        (lang === 'fa'
          ? 'لطفاً اسناد پیوست‌شده را تحلیل و خلاصه‌سازی کن.'
          : 'Please analyze and summarize the attached documents.')
    );
    setInput('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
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
      <header className="glass-3d-panel pointer-events-auto flex items-center justify-between gap-4 border-b px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={copy.sidebarToggle}
            className="glass-3d-btn lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-slate-950 dark:text-white">
              {conversation.title}
            </h1>
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span className="truncate">{runtimeLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{copy.modes[conversation.mode].label}</span>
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

      {/* Workspace Mode & Cloudflare Model Toolbar */}
      <div
        data-pixel-block="true"
        className="glass-3d-panel pointer-events-auto border-b px-4 py-2.5 sm:px-6"
      >
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="glass-3d-input flex items-center gap-1 rounded-xl p-1">
            {modeTabs.map(({ id, label, Icon }) => {
              const active = conversation.mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onModeChange(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'glass-3d-primary text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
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
              className="text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap"
            >
              {copy.modelLabel}:
            </label>
            <select
              id="cf-model-select"
              value={conversation.model}
              onChange={(e) => onModelChange(e.target.value)}
              title={copy.modelPreviewHint}
              className="glass-3d-input h-9 max-w-[240px] rounded-xl px-2.5 text-xs font-medium text-slate-950 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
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
            <div className="py-8 sm:py-14 space-y-8">
              <div className="glass-3d-card mx-auto max-w-xl space-y-3 rounded-2xl px-6 py-6 text-center">
                <h2 className="font-pixel text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white [text-wrap:balance]">
                  {copy.emptyTitle}
                </h2>
                <p className="mx-auto max-w-xl text-sm sm:text-[15px] leading-relaxed text-slate-800 dark:text-slate-200">
                  {copy.emptySubtitle}
                </p>
                <p className="mx-auto max-w-lg text-xs text-slate-600 dark:text-slate-300">
                  {copy.modelPreviewHint}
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
          ) : (
            <div className="space-y-6">
              {conversation.messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const isLastAssistant =
                  !isUser && idx === conversation.messages.length - 1;

                return (
                  <article
                    key={msg.id}
                    className={`rounded-2xl px-4 py-4 sm:px-5 ${
                      msg.error
                        ? 'border border-red-300 dark:border-red-800/70 bg-red-50/90 dark:bg-red-950/60 backdrop-blur-xl shadow-lg'
                        : 'glass-3d-card'
                    }`}
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        <span className="font-semibold text-slate-950 dark:text-white">
                          {isUser ? copy.you : copy.assistant}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTimestamp(msg.createdAt)}</span>
                      </div>

                      {msg.content && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors cursor-pointer"
                          >
                            {copiedMessageId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>{copy.copied}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>{copy.copy}</span>
                              </>
                            )}
                          </button>

                          {isLastAssistant && !isStreaming && (
                            <button
                              type="button"
                              onClick={onRegenerateLast}
                              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>{msg.error ? copy.retry : copy.regenerate}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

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

      {/* Prominent Floating 3D Glossy Composer Dock */}
      <div className="pointer-events-none px-3 pb-3 pt-1 sm:px-6 sm:pb-5">
        <div
          data-pixel-block="true"
          className="glass-3d-composer pointer-events-auto mx-auto max-w-3xl rounded-3xl p-3 sm:p-4 space-y-2.5"
        >
          {/* Prominent Composer Header + Speed Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() => textareaRef.current?.focus()}
              className="inline-flex items-center gap-2 text-start cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-[3px] bg-blue-600 dark:bg-blue-400 shadow-[0_0_10px_rgba(37,99,235,0.65)] shrink-0"
              />
              <span className="font-pixel text-xs sm:text-[13px] font-bold tracking-tight text-slate-950 dark:text-white">
                {copy.composerTitle}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleFastMode}
              aria-pressed={fastMode}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                fastMode
                  ? 'glass-3d-primary text-white'
                  : 'glass-3d-btn text-slate-800 dark:text-slate-100'
              }`}
            >
              <Zap className="h-3.5 w-3.5 shrink-0" />
              <span>{fastMode ? copy.speedFast : copy.speedDeep}</span>
            </button>
          </div>

          {attachmentError && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/95 dark:bg-amber-950/70 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
              <span>{attachmentError}</span>
              <button
                type="button"
                onClick={onDismissAttachmentError}
                className="rounded p-1 hover:bg-amber-200/50 dark:hover:bg-amber-900/50 cursor-pointer"
                aria-label={copy.close}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {attachedDocs.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {attachedDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="glass-3d-btn inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                >
                  <FileText className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="max-w-[160px] truncate font-medium">
                    {doc.name}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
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
          <div className="glass-3d-composer-well flex flex-col gap-2 rounded-2xl p-2.5">
            <textarea
              ref={textareaRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={copy.modes[conversation.mode].placeholder}
              className="max-h-[190px] min-h-[56px] w-full resize-none bg-transparent px-1.5 py-1 text-[15px] sm:text-base font-medium leading-6 text-slate-950 dark:text-white placeholder:text-slate-600 dark:placeholder:text-slate-300/80 focus:outline-none"
            />

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-900/10 dark:border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".txt,.md,.markdown,.csv,.tsv,.json,.jsonl,.pdf,.ts,.tsx,.js,.jsx,.py,.html,.css,.sql,.yml,.yaml,.toml,.xml,.log"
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
                  onClick={() => fileInputRef.current?.click()}
                  title={copy.attachFiles}
                  aria-label={copy.attachFiles}
                  className="glass-3d-btn inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Paperclip className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span className="hidden sm:inline">{copy.attachShort}</span>
                </button>

                <span className="hidden md:inline truncate text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {copy.inputHint}
                </span>
              </div>

              {isStreaming ? (
                <button
                  type="button"
                  onClick={onStopStreaming}
                  aria-label={copy.stop}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-4 text-xs font-semibold text-white shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span className="font-pixel">{copy.stop}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!input.trim() && attachedDocs.length === 0}
                  aria-label={copy.send}
                  className="glass-3d-primary inline-flex h-10 items-center gap-2 rounded-xl disabled:opacity-45 disabled:shadow-none px-5 text-xs sm:text-sm font-semibold text-white cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <ArrowUp className="h-4 w-4" />
                  <span className="font-pixel">{copy.send}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
