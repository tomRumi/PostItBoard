import { useState } from 'react';

/** Colour theme: 'auto' follows the system setting; the choice is kept in this browser. */
type Theme = 'auto' | 'light' | 'dark';
const KEY = 'postitboard.theme';
const NEXT: Record<Theme, Theme> = { auto: 'light', light: 'dark', dark: 'auto' };
const LABEL: Record<Theme, string> = { auto: '◐ Auto', light: '☀ Light', dark: '☾ Dark' };

const stored = (): Theme => {
  const t = localStorage.getItem(KEY);
  return t === 'light' || t === 'dark' ? t : 'auto';
};

/** Sets <html data-theme>; the stylesheet turns it into color-scheme. Call once before the first render. */
export function applyTheme(t: Theme = stored()) {
  if (t === 'auto') { delete document.documentElement.dataset.theme; localStorage.removeItem(KEY); }
  else { document.documentElement.dataset.theme = t; localStorage.setItem(KEY, t); }
}

export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>(stored);
  const next = NEXT[theme];
  return (
    <button className="theme-switch" title={`Colour theme: ${theme}. Click for ${next}.`} aria-label={`Colour theme: ${theme}`}
      onClick={() => { applyTheme(next); setTheme(next); }}>
      {LABEL[theme]}
    </button>
  );
}
