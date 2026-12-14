import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { CopyBundle } from '../lib/i18n';

interface DeployGuideModalProps {
  open: boolean;
  copy: CopyBundle;
  onClose: () => void;
}

export function DeployGuideModal({
  open,
  copy,
  onClose,
}: DeployGuideModalProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  if (!open) return null;

  const handleCopy = async (idx: number, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="deploy-modal-title"
        className="glass-3d-card flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/12 px-5 py-4">
          <div>
            <h2
              id="deploy-modal-title"
              className="font-pixel text-base font-semibold text-slate-950 dark:text-white"
            >
              {copy.deployTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {copy.deploySubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="glass-3d-btn rounded-xl p-1.5 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {copy.deploySteps.map((step, idx) => (
            <section
              key={idx}
              className="glass-3d-panel rounded-xl border p-4 space-y-2.5"
            >
              <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                {step.title}
              </h3>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {step.body}
              </p>
              {step.code && (
                <div
                  dir="ltr"
                  className="glass-3d-input overflow-hidden rounded-xl text-left"
                >
                  <div className="flex items-center justify-end border-b border-slate-900/10 dark:border-white/12 px-3 py-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(idx, step.code!)}
                      className="glass-3d-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {copiedIdx === idx ? (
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
                  </div>
                  <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-slate-900 dark:text-slate-100">
                    <code>{step.code}</code>
                  </pre>
                </div>
              )}
            </section>
          ))}
        </div>

        <div className="flex justify-end border-t border-slate-900/10 dark:border-white/12 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="glass-3d-primary rounded-xl px-4 py-2 text-xs font-medium text-white cursor-pointer"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
}
