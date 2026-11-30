import { en, type ServerErrors } from './locales/en.js';
import { LANGS, type Lang, type Locale } from './types.js';

export { LANGS } from './types.js';
export type { AiLocale, Lang, LangInfo, Locale, VoiceLocale, WordTable } from './types.js';
export type { Messages, ServerErrors } from './locales/en.js';
import { t, plural, type Params } from './format.js';
export { t, plural };
export type { Params };

/**
 * English is always here. The other languages are big, so each loads in its own file only when a child picks it
 * (loadLocale). Until it arrives, getLocale gives English, so nothing is ever missing.
 */
const LOCALES: Partial<Record<Lang, Locale>> = { en };

const LOADERS: Record<Exclude<Lang, 'en'>, () => Promise<Locale>> = {
  fr: () => import('./locales/fr.js').then((m) => m.fr),
  es: () => import('./locales/es.js').then((m) => m.es),
  pcm: () => import('./locales/pcm.js').then((m) => m.pcm),
};

export function getLocale(lang: Lang): Locale {
  return LOCALES[lang] ?? en;
}

export function isLocaleLoaded(lang: Lang): boolean {
  return LOCALES[lang] !== undefined;
}

/** Loads a language's text once; later calls reuse it. */
export async function loadLocale(lang: Lang): Promise<Locale> {
  const ready = LOCALES[lang];
  if (ready) return ready;
  const locale = await LOADERS[lang as Exclude<Lang, 'en'>]();
  LOCALES[lang] = locale;
  return locale;
}

/** Loads every language, for tests and scripts that check all of them. */
export async function loadAllLocales(): Promise<void> {
  await Promise.all(LANGS.map((l) => loadLocale(l.id)));
}

export function isLang(value: unknown): value is Lang {
  return LANGS.some((l) => l.id === value);
}

/**
 * The language to start with when a child has not picked one: the first browser language that is French
 * or Spanish, otherwise English. A Nigerian English browser stays English; the child can pick Pidgin.
 */
export function guessLang(navigatorLanguages: readonly string[] | undefined): Lang {
  for (const tag of navigatorLanguages ?? []) {
    const base = tag.toLowerCase().split('-')[0];
    if (base === 'fr') return 'fr';
    if (base === 'es') return 'es';
    if (base === 'en') return 'en';
  }
  return 'en';
}
/** A message function bound to one language: `tr('btn.close')`, `tr('keys.type', { label })`. */
export type Translate = (key: string, params?: Params) => string;
/** The message function of a language, for code outside React. */
export function translator(lang: Lang): Translate {
  const { messages } = getLocale(lang);
  return (key, params) => t(messages, key, params);
}
/** A localized server/AI error message, falling back to English if needed. */
export function serverError(lang: Lang, key: keyof ServerErrors, params?: Params): string {
  const dict = getLocale(lang).serverErrors as Record<string, string>;
  const raw = dict[key] ?? en.serverErrors[key];
  return params ? t({ [key]: raw }, key, params) : raw;
}
/** The count message (`key.one` / `key.other`) of a language. */
export function pluralIn(lang: Lang, key: string, n: number): string {
  return plural(getLocale(lang).messages, key, n, lang);
}
/** `one` or `other` for a count, by the language's plural rule (Pidgin counts like English). */
export function pluralForm(lang: Lang, n: number): 'one' | 'other' {
  return new Intl.PluralRules(lang === 'pcm' ? 'en' : lang).select(n) === 'one' ? 'one' : 'other';
}
