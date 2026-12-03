import { useEffect, useState } from 'react';

const STORAGE_KEY = 'color-scheme';

export function getStoredTheme() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : 'system';
  } catch {
    return 'system';
  }
}

export function getSystemPrefersDark() {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyThemePreference(pref) {
  const scheme = pref === 'light' || pref === 'dark' ? pref : 'light dark';
  try {
    if (pref === 'light' || pref === 'dark') {
      localStorage.setItem(STORAGE_KEY, pref);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures in restricted contexts
  }

  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', scheme);

  const resolvedDark = pref === 'dark' || (pref === 'system' && getSystemPrefersDark());
  document.documentElement.classList.toggle('dark', resolvedDark);
}

export function useThemePreference() {
  const [theme, setThemeState] = useState(getStoredTheme);
  const [systemDark, setSystemDark] = useState(getSystemPrefersDark);

  useEffect(() => {
    applyThemePreference(theme);
  }, [theme]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return undefined;

    const handleMediaChange = (e) => {
      setSystemDark(e.matches);
      if (getStoredTheme() === 'system') {
        document.documentElement.classList.toggle('dark', e.matches);
      }
    };
    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        const next = getStoredTheme();
        setThemeState(next);
        applyThemePreference(next);
      }
    };

    media.addEventListener('change', handleMediaChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      media.removeEventListener('change', handleMediaChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return {
    theme,
    setTheme: (next) => {
      setThemeState(next);
      applyThemePreference(next);
    },
    systemLabel: systemDark ? 'Dark' : 'Light',
  };
}
