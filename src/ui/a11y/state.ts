export const A11Y_KEY = 'gio.a11y';

export interface A11yPrefs {
  highContrast: boolean;
  dyslexiaFont: boolean;
  speechRate: number;
}

export const DEFAULT_A11Y: A11yPrefs = {
  highContrast: false,
  dyslexiaFont: false,
  speechRate: 0.95,
};

export function parseA11y(raw: string | null): A11yPrefs {
  if (!raw) return DEFAULT_A11Y;
  try {
    const o = JSON.parse(raw) as Partial<A11yPrefs>;
    const rate = typeof o.speechRate === 'number' && Number.isFinite(o.speechRate)
      ? Math.max(0.7, Math.min(1.25, o.speechRate))
      : 0.95;
    return {
      highContrast: Boolean(o.highContrast),
      dyslexiaFont: Boolean(o.dyslexiaFont),
      speechRate: Math.round(rate * 100) / 100,
    };
  } catch {
    return DEFAULT_A11Y;
  }
}

export function readA11y(): A11yPrefs {
  try {
    return parseA11y(window.localStorage.getItem(A11Y_KEY));
  } catch {
    return DEFAULT_A11Y;
  }
}

export function applyA11y(prefs: A11yPrefs): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (prefs.highContrast) root.dataset['contrast'] = 'high';
  else delete root.dataset['contrast'];
  if (prefs.dyslexiaFont) root.dataset['dyslexia'] = 'on';
  else delete root.dataset['dyslexia'];
}

export function writeA11y(next: A11yPrefs): A11yPrefs {
  try {
    window.localStorage.setItem(A11Y_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors.
  }
  applyA11y(next);
  return next;
}
