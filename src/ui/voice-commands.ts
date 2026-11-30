import { getLocale, isLocaleLoaded, type Lang } from '../i18n/index.js';

export type VoiceCommand =
  | 'run'
  | 'pause'
  | 'step'
  | 'slower'
  | 'faster'
  | 'zoom'
  | 'explain'
  | 'save'
  | 'clear'
  | 'new'
  | 'undo'
  | 'quests'
  | 'hint'
  | 'quiet'
  | 'talk';

const fold = (text: string): string =>
  text.replace(/’/g, "'").normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const lookupCache = new Map<string, Map<string, VoiceCommand>>();

function lookupFor(lang: Lang): Map<string, VoiceCommand> {
  const key = `${lang}:${isLocaleLoaded(lang) ? '1' : '0'}`;
  const hit = lookupCache.get(key);
  if (hit) return hit;
  const map = new Map<string, VoiceCommand>();
  const addLocale = (l: Lang) => {
    for (const [command, phrases] of Object.entries(getLocale(l).voice.phrases) as [VoiceCommand, readonly string[]][]) {
      for (const p of phrases) {
        const folded = fold(p);
        if (!map.has(folded)) map.set(folded, command);
      }
    }
  };
  if (lang !== 'en') addLocale(lang);
  addLocale('en');
  lookupCache.set(key, map);
  return map;
}

/** Lower-case, fold accents, drop punctuation and polite or wake words ("please", "hey Gio", "tortue"). */
export function normalise(text: string, lang: Lang = 'en'): string {
  const wakeWords = new Set<string>([
    ...getLocale('en').voice.wakeWords.map(fold),
    ...(lang === 'en' ? [] : getLocale(lang).voice.wakeWords.map(fold)),
  ]);
  const wakeList = [...wakeWords].filter(Boolean).sort((a, b) => b.length - a.length);
  const wakePattern = new RegExp(`(?<=^|\\s)(?:${wakeList.map(escapeRegex).join('|')})(?=\\s|$)`, 'g');
  return fold(text)
    .replace(/[^\p{L}' ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(wakePattern, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseVoiceCommand(text: string, lang: Lang = 'en'): VoiceCommand | null {
  const map = lookupFor(lang);
  return map.get(normalise(text, lang)) ?? (lang === 'en' ? null : map.get(normalise(text, 'en')) ?? null);
}
