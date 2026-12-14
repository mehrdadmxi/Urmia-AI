import { useRef, useState } from 'react';
import {
  Cloud,
  Download,
  MessageSquarePlus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { CopyBundle } from '../lib/i18n';
import type { AppLang } from '../lib/models';
import type { Conversation } from '../lib/storage';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeId: string;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onOpenDeployGuide: () => void;
  copy: CopyBundle;
  lang: AppLang;
}

export function Sidebar({
  open,
  onClose,
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onDelete,
  onClearAll,
  onExport,
  onImportFile,
  onOpenDeployGuide,
  copy,
  lang,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = conversations.filter((conv) => {
    if (!normalizedQuery) return true;
    if (conv.title.toLowerCase().includes(normalizedQuery)) return true;
    return conv.messages.some((m) =>
      m.content.toLowerCase().includes(normalizedQuery)
    );
  });

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayCutoff = startOfToday.getTime();

  const todayChats = filtered.filter((c) => c.updatedAt >= todayCutoff);
  const earlierChats = filtered.filter((c) => c.updatedAt < todayCutoff);

  const formatTime = (ts: number) => {
    try {
      return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  };

  const renderGroup = (label: string, items: Conversation[]) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-1">
        <div className="px-2.5 pt-2 pb-1 text-xs font-medium text-slate-600 dark:text-slate-300">
          {label}
        </div>
        {items.map((conv) => {
          const isActive = conv.id === activeId;
          return (
            <div
              key={conv.id}
              className={`group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm transition-all ${
                isActive
                  ? 'glass-3d-btn text-slate-950 dark:text-white'
                  : 'text-slate-800 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-white/10 border border-transparent'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelect(conv.id);
                  onClose();
                }}
                className="min-w-0 flex-1 text-start cursor-pointer"
              >
                <div className="truncate font-medium">{conv.title}</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>{copy.modes[conv.mode].label}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatTime(conv.updatedAt)}</span>
                </div>
              </button>
              <button
                type="button"
                aria-label={copy.deleteChat}
                title={copy.deleteChat}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(conv.id);
                }}
                className="shrink-0 rounded p-1.5 text-slate-600 opacity-75 hover:bg-white/80 hover:text-red-700 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-red-400 group-hover:opacity-100 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  const sidebarContent = (
    <aside className="glass-3d-panel pointer-events-auto flex h-full w-[272px] flex-col border-e">
      {/* Brand & Mobile Close */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-900/8 dark:border-white/12">
        <span className="font-pixel text-sm font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0">
          {copy.brandName}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.close}
          className="lg:hidden rounded-lg p-1.5 text-slate-700 hover:bg-white/80 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Action & Search */}
      <div className="p-3 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onClose();
          }}
          className="glass-3d-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          <MessageSquarePlus className="h-4 w-4 shrink-0" />
          <span>{copy.newChat}</span>
        </button>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchChats}
            className="glass-3d-input w-full rounded-xl py-2 ps-9 pe-3 text-sm text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-3">
        {conversations.length === 0 ? (
          <div className="px-2 py-8 text-center text-xs text-slate-600 dark:text-slate-300">
            {copy.noChatsYet}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-2 py-8 text-center text-xs text-slate-600 dark:text-slate-300">
            {copy.noSearchResults}
          </div>
        ) : (
          <>
            {renderGroup(copy.today, todayChats)}
            {renderGroup(copy.earlier, earlierChats)}
          </>
        )}
      </div>

      {/* Footer Utilities */}
      <div className="border-t border-slate-900/8 dark:border-white/12 p-3 space-y-2">
        <button
          type="button"
          onClick={() => {
            onOpenDeployGuide();
            onClose();
          }}
          className="glass-3d-btn flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <Cloud className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="truncate">{copy.deployGuide}</span>
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExport}
            className="glass-3d-btn flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>{copy.exportHistory}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="glass-3d-btn flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" />
            <span>{copy.importHistory}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportFile(file);
              }
              e.target.value = '';
            }}
          />
        </div>

        {conversations.length > 0 && (
          <div className="pt-1">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 hover:bg-red-500/10 hover:text-red-700 dark:text-slate-300 dark:hover:bg-red-500/20 dark:hover:text-red-300 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{copy.clearAllChats}</span>
              </button>
            ) : (
              <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-2 space-y-2">
                <div className="text-xs text-red-700 dark:text-red-300">
                  {copy.confirmClearAll}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="flex-1 rounded bg-red-600 hover:bg-red-700 px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
                  >
                    {copy.confirm}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="flex-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    {copy.cancel}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block h-full shrink-0">{sidebarContent}</div>

      {/* Mobile slide-over */}
      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onClose}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
