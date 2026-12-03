import React from 'react';
import { Monitor, Moon, Sun, Settings, Store, X } from 'lucide-react';
import { Field, FieldDescription, FieldLabel } from '@ui-sdk/react/field';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control';
import { Button } from '@ui-sdk/react/button';
import { useThemePreference } from '../../utils/theme';
import { APP_LANGUAGES, useLanguagePreference } from '../../utils/i18n';

export default function SettingsModal({ onClose, onOpenShopProfile, showShopProfile = false }) {
  const { theme, setTheme, systemLabel } = useThemePreference();
  const { lang, setLang, t } = useLanguagePreference();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm grid place-items-center p-4"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5 text-left">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Settings className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="settings-title" className="text-base font-bold text-slate-900 dark:text-white">
                {t('settingsTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('settingsSub')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <Field className="space-y-2">
          <FieldLabel className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {t('appearance')}
          </FieldLabel>
          <SegmentedControl
            value={theme}
            onValueChange={(val) => {
              if (val) setTheme(val);
            }}
            aria-label="Theme mode"
            className="relative grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
          >
            <SegmentedControlIndicator className="rounded-lg bg-white dark:bg-slate-800 shadow-sm border border-slate-200/80 dark:border-slate-700" />
            <SegmentedControlItem
              value="system"
              className="relative z-10 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 data-[checked]:text-slate-900 dark:data-[checked]:text-white cursor-pointer"
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              <span>System</span>
            </SegmentedControlItem>
            <SegmentedControlItem
              value="light"
              className="relative z-10 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 data-[checked]:text-slate-900 dark:data-[checked]:text-white cursor-pointer"
            >
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Light</span>
            </SegmentedControlItem>
            <SegmentedControlItem
              value="dark"
              className="relative z-10 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 data-[checked]:text-slate-900 dark:data-[checked]:text-white cursor-pointer"
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dark</span>
            </SegmentedControlItem>
          </SegmentedControl>
          <FieldDescription className="text-xs text-slate-500 dark:text-slate-400">
            {theme === 'system'
              ? `Following your device preference (currently ${systemLabel}).`
              : `Pinned to ${theme === 'dark' ? 'Dark' : 'Light'} mode.`}
          </FieldDescription>
        </Field>

        <Field className="space-y-2">
          <FieldLabel className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {t('languageLabel')}
          </FieldLabel>
          <SegmentedControl
            value={lang}
            onValueChange={(val) => {
              if (val) setLang(val);
            }}
            aria-label="App language"
            className="relative grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
          >
            <SegmentedControlIndicator className="rounded-lg bg-white dark:bg-slate-800 shadow-sm border border-slate-200/80 dark:border-slate-700" />
            {APP_LANGUAGES.map((item) => (
              <SegmentedControlItem
                key={item.code}
                value={item.code}
                className="relative z-10 flex items-center justify-center py-2 px-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 data-[checked]:text-slate-900 dark:data-[checked]:text-white cursor-pointer"
              >
                {item.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </Field>

        {showShopProfile && onOpenShopProfile && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              onClick={() => {
                onClose();
                onOpenShopProfile();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-sm font-semibold transition cursor-pointer"
            >
              <Store className="w-4 h-4 text-emerald-500" aria-hidden="true" />
              <span>{t('editShopProfile')}</span>
            </Button>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <Button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition cursor-pointer"
          >
            {t('done')}
          </Button>
        </div>
      </div>
    </div>
  );
}
