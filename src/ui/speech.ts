import { useCallback, useEffect, useRef, useState } from 'react';
import { getLocale, isLang, type Lang } from '../i18n/index.js';
import { readA11y } from './a11y/state';
import { speakable, voiceLangs } from './speakable';

export { speakable, voiceLangs } from './speakable';

const KEY = 'gio.readAloud';

/** The language GIO is showing (LangProvider sets <html lang>), so French text is read by a French voice. */
function appLang(): Lang {
  if (typeof document !== 'undefined' && isLang(document.documentElement.lang)) return document.documentElement.lang;
  return 'en';
}

export function pickVoice(voices: readonly SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice | null {
  const langs = isLang(lang) ? getLocale(lang).voice.speechLangs : voiceLangs(lang);
  for (const candidate of langs) {
    const target = candidate.toLowerCase().replace('_', '-');
    const exact = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace('_', '-') === target;
    const sameBase = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().startsWith(target.slice(0, 2));
    const voice =
      voices.find((v) => exact(v) && v.localService) ??
      voices.find(exact) ??
      (target.length === 2 ? voices.find((v) => sameBase(v) && v.localService) ?? voices.find(sameBase) : undefined);
    if (voice) return voice;
  }
  return null;
}

/**
 * Reads the turtle's messages aloud with the browser's built-in voices, so children who can't read yet
 * can still use GIO. Speech is generated on the device where the browser supports it.
 */
export function useReadAloud(defaultOn: boolean, lang?: Lang) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [enabled, setEnabledState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(KEY);
      return saved === null ? defaultOn : saved === 'on';
    } catch {
      return defaultOn;
    }
  });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => (supported ? window.speechSynthesis.getVoices() : []));
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const activeLang: Lang = lang ?? appLang();
  const langRef = useRef<Lang>(activeLang);
  langRef.current = activeLang;

  useEffect(() => {
    if (!supported) return;
    const sync = () => setVoices(window.speechSynthesis.getVoices());
    sync();
    window.speechSynthesis.addEventListener?.('voiceschanged', sync);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', sync);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const hasVoice = supported && (voices.length === 0 || pickVoice(voices, activeLang) !== null);

  const setEnabled = useCallback(
    (on: boolean) => {
      setEnabledState(on);
      try {
        localStorage.setItem(KEY, on ? 'on' : 'off');
      } catch {
        /* storage blocked: the setting lasts for this visit */
      }
      if (!on && supported) window.speechSynthesis.cancel();
    },
    [supported],
  );

  const speak = useCallback(
    (text: string, force = false) => {
      if (!supported || (!enabledRef.current && !force)) return;
      const targetLang = langRef.current;
      const pieces = speakable(text, targetLang);
      if (pieces.length === 0) return;
      const currentVoices = window.speechSynthesis.getVoices();
      const voice = pickVoice(currentVoices, targetLang);
      if (currentVoices.length > 0 && !voice) return;
      window.speechSynthesis.cancel();
      const langs = getLocale(targetLang).voice.speechLangs;
      const rate = readA11y().speechRate;
      // One sentence (or a few short ones) per utterance: the voice pauses between them and long text is not cut off.
      for (const piece of pieces) {
        const u = new SpeechSynthesisUtterance(piece);
        if (voice) u.voice = voice;
        u.lang = voice?.lang ?? langs[0]!;
        u.rate = rate;
        u.pitch = 1.1;
        window.speechSynthesis.speak(u);
      }
    },
    [supported],
  );

  return { supported, enabled, setEnabled, speak, hasVoice };
}
