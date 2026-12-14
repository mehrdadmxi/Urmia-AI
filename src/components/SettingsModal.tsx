import { useState } from 'react';
import { X } from 'lucide-react';
import type { CopyBundle } from '../lib/i18n';
import {
  CLOUDFLARE_MODELS,
  type AppLang,
  type AppTheme,
} from '../lib/models';
import type { AppSettings } from '../lib/storage';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  copy: CopyBundle;
  onClose: () => void;
  onSave: (next: AppSettings) => void;
}

export function SettingsModal({
  open,
  settings,
  copy,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [lang, setLang] = useState<AppLang>(settings.lang);
  const [theme, setTheme] = useState<AppTheme>(settings.theme);
  const [defaultModel, setDefaultModel] = useState<string>(settings.defaultModel);
  const [customPrompt, setCustomPrompt] = useState<string>(settings.customPrompt);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="glass-3d-card w-full max-w-lg rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/12 px-5 py-4">
          <div>
            <h2
              id="settings-modal-title"
              className="font-pixel text-base font-semibold text-slate-950 dark:text-white"
            >
              {copy.settingsTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {copy.settingsDesc}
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

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-800 dark:text-slate-200">
                {copy.languageLabel}
              </label>
              <div className="glass-3d-input grid grid-cols-2 gap-1 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setLang('fa')}
                  className={`rounded-lg py-1.5 text-xs font-medium cursor-pointer transition-all ${
                    lang === 'fa'
                      ? 'glass-3d-primary text-white'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  فارسی
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`rounded-lg py-1.5 text-xs font-medium cursor-pointer transition-all ${
                    lang === 'en'
                      ? 'glass-3d-primary text-white'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-800 dark:text-slate-200">
                {copy.themeLabel}
              </label>
              <div className="glass-3d-input grid grid-cols-2 gap-1 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`rounded-lg py-1.5 text-xs font-medium cursor-pointer transition-all ${
                    theme === 'light'
                      ? 'glass-3d-primary text-white'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {copy.themeLight}
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`rounded-lg py-1.5 text-xs font-medium cursor-pointer transition-all ${
                    theme === 'dark'
                      ? 'glass-3d-primary text-white'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {copy.themeDark}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="default-model-select"
              className="block text-xs font-medium text-slate-800 dark:text-slate-200"
            >
              {copy.defaultModelLabel}
            </label>
            <select
              id="default-model-select"
              value={defaultModel}
              onChange={(e) => setDefaultModel(e.target.value)}
              className="glass-3d-input w-full rounded-xl px-3 py-2 text-sm text-slate-950 dark:text-white focus:border-blue-600 focus:outline-none"
            >
              {CLOUDFLARE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} — {lang === 'fa' ? m.descriptionFa : m.descriptionEn}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="custom-system-prompt"
              className="block text-xs font-medium text-slate-800 dark:text-slate-200"
            >
              {copy.customPromptLabel}
            </label>
            <textarea
              id="custom-system-prompt"
              rows={4}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder={copy.customPromptPlaceholder}
              className="glass-3d-input w-full rounded-xl px-3 py-2 text-sm leading-relaxed text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-900/10 dark:border-white/12 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="glass-3d-btn rounded-xl px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {copy.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({
                lang,
                theme,
                defaultModel,
                customPrompt,
                fastMode: settings.fastMode,
                autoSpeak: settings.autoSpeak,
              });
              onClose();
            }}
            className="glass-3d-primary rounded-xl px-4 py-2 text-xs font-medium text-white cursor-pointer"
          >
            {copy.saveSettings}
          </button>
        </div>
      </div>
    </div>
  );
}
