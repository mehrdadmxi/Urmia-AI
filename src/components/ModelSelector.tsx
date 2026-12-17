import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';
import { CLOUDFLARE_MODELS, type AppLang } from '../lib/models';

interface ModelSelectorProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  lang: AppLang;
  onChange: (modelId: string) => void;
  variant?: 'toolbar' | 'modal';
  fullWidth?: boolean;
}

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  isMobileSheet: boolean;
}

export function ModelSelector({
  id,
  ariaLabel,
  value,
  lang,
  onChange,
  variant = 'toolbar',
  fullWidth = false,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords>({
    top: 64,
    left: 16,
    width: 400,
    maxHeight: 420,
    isMobileSheet: false,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const selectedModel =
    CLOUDFLARE_MODELS.find((m) => m.id === value) ?? CLOUDFLARE_MODELS[0];

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobileSheet = vw < 640;

    if (isMobileSheet) {
      setCoords({
        top: 0,
        left: 0,
        width: vw,
        maxHeight: Math.round(vh * 0.72),
        isMobileSheet: true,
      });
      return;
    }

    const desiredWidth = Math.min(440, vw - 24);
    const spaceBelow = vh - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    const openUpward = spaceBelow < 260 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      220,
      Math.min(460, openUpward ? spaceAbove : spaceBelow)
    );

    const alignedLeft =
      lang === 'fa' ? rect.left : rect.right - desiredWidth;
    const clampedLeft = Math.max(
      12,
      Math.min(vw - desiredWidth - 12, alignedLeft)
    );

    const top = openUpward
      ? Math.max(12, rect.top - maxHeight - 8)
      : rect.bottom + 8;

    setCoords({
      top,
      left: clampedLeft,
      width: desiredWidth,
      maxHeight,
      isMobileSheet: false,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, lang]);

  useEffect(() => {
    if (!open) return;

    const handleResizeOrScroll = () => updatePosition();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    window.addEventListener('resize', handleResizeOrScroll);
    window.addEventListener('scroll', handleResizeOrScroll, true);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown, true);

    return () => {
      window.removeEventListener('resize', handleResizeOrScroll);
      window.removeEventListener('scroll', handleResizeOrScroll, true);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [open]);

  const roleText = (m: (typeof CLOUDFLARE_MODELS)[number]) =>
    lang === 'fa' ? m.roleFa : m.roleEn;
  const descText = (m: (typeof CLOUDFLARE_MODELS)[number]) =>
    lang === 'fa' ? m.descriptionFa : m.descriptionEn;

  const menuTitle =
    lang === 'fa'
      ? 'انتخاب مدل و کاربرد هر مدل'
      : 'Select Model & Capability';

  const triggerClass =
    variant === 'modal'
      ? 'glass-3d-input flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-slate-950 dark:text-white focus:border-blue-600 focus:outline-none cursor-pointer'
      : `glass-ultra-control flex h-9 items-center justify-between gap-2 rounded-xl px-3 text-start text-xs text-slate-950 dark:text-slate-100 focus:border-blue-600 focus:outline-none cursor-pointer ${
          fullWidth ? 'w-full' : 'max-w-[270px] md:max-w-[330px]'
        }`;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={triggerClass}
      >
        <div className="flex min-w-0 items-center gap-1.5 truncate">
          <span className="truncate font-semibold">{selectedModel.label}</span>
          <span
            aria-hidden="true"
            className="text-slate-400 dark:text-slate-500 shrink-0"
          >
            ·
          </span>
          <span className="truncate text-[11px] font-medium text-blue-700 dark:text-blue-300">
            {roleText(selectedModel)}
          </span>
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-slate-300 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          coords.isMobileSheet ? (
            <div
              data-model-selector-portal="true"
              className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/45 p-2.5 backdrop-blur-[2px]"
            >
              <div
                ref={popoverRef}
                role="listbox"
                aria-label={ariaLabel ?? menuTitle}
                dir={lang === 'fa' ? 'rtl' : 'ltr'}
                className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-900/12 dark:border-white/18 bg-white/95 dark:bg-slate-900/95 shadow-2xl backdrop-blur-2xl"
                style={{ maxHeight: `${coords.maxHeight}px` }}
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-900/10 dark:border-white/12 px-4 py-3">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {menuTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label={lang === 'fa' ? 'بستن' : 'Close'}
                    className="rounded-lg p-1 text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="overflow-y-auto p-1.5 space-y-1">
                  {CLOUDFLARE_MODELS.map((m) => {
                    const isSelected = m.id === selectedModel.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChange(m.id);
                          setOpen(false);
                        }}
                        className={`flex w-full items-start justify-between gap-2.5 rounded-xl px-3 py-2.5 text-start transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600/12 dark:bg-blue-500/20 ring-1 ring-blue-600/35 dark:ring-blue-400/40'
                            : 'hover:bg-slate-900/5 dark:hover:bg-white/8'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                            <span className="text-[13px] font-semibold text-slate-950 dark:text-white">
                              {m.label}
                            </span>
                            <span
                              aria-hidden="true"
                              className="text-slate-400 dark:text-slate-500"
                            >
                              ·
                            </span>
                            <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                              {roleText(m)}
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                            {descText(m)}
                          </p>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                            <span>{m.provider}</span>
                            <span aria-hidden="true">·</span>
                            <span>{m.contextLabel}</span>
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div
              ref={popoverRef}
              data-model-selector-portal="true"
              role="listbox"
              aria-label={ariaLabel ?? menuTitle}
              dir={lang === 'fa' ? 'rtl' : 'ltr'}
              className="fixed z-[80] flex flex-col overflow-hidden rounded-2xl border border-slate-900/12 dark:border-white/18 bg-white/95 dark:bg-slate-900/95 shadow-2xl backdrop-blur-2xl"
              style={{
                top: `${coords.top}px`,
                left: `${coords.left}px`,
                width: `${coords.width}px`,
                maxHeight: `${coords.maxHeight}px`,
              }}
            >
              <div className="border-b border-slate-900/10 dark:border-white/12 px-3.5 py-2.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                {menuTitle}
              </div>

              <div className="overflow-y-auto p-1.5 space-y-1">
                {CLOUDFLARE_MODELS.map((m) => {
                  const isSelected = m.id === selectedModel.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(m.id);
                        setOpen(false);
                        triggerRef.current?.focus();
                      }}
                      className={`flex w-full items-start justify-between gap-2.5 rounded-xl px-3 py-2 text-start transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-600/12 dark:bg-blue-500/20 ring-1 ring-blue-600/35 dark:ring-blue-400/40'
                          : 'hover:bg-slate-900/5 dark:hover:bg-white/8'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                          <span className="text-xs font-semibold text-slate-950 dark:text-white">
                            {m.label}
                          </span>
                          <span
                            aria-hidden="true"
                            className="text-slate-400 dark:text-slate-500"
                          >
                            ·
                          </span>
                          <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                            {roleText(m)}
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                          {descText(m)}
                        </p>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>{m.provider}</span>
                          <span aria-hidden="true">·</span>
                          <span>{m.contextLabel}</span>
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ),
          document.body
        )}
    </>
  );
}
