import { useCallback, useEffect, useRef, useState } from 'react';
import { getLocale, translator, type Lang } from '../i18n/index.js';

/* Minimal typing for the Web Speech API, which TypeScript's DOM library doesn't include. */
interface SpeechRecognitionResultLike {
  0: { transcript: string };
  isFinal: boolean;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => SpeechRecognitionLike;

function recognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Tap-to-talk speech input using the browser's built-in speech recognition.
 * It only listens after a tap and stops after one phrase; nothing is recorded by GIO.
 */
export function useVoice(onText: (text: string) => void, lang: Lang = 'en') {
  const [supported] = useState(() => typeof window !== 'undefined' && recognitionCtor() !== null);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => () => recRef.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor || recRef.current) return;
    const current = langRef.current;
    const tr = translator(current);
    const recLang = getLocale(current).voice.recognitionLang;
    const rec = new Ctor();
    rec.lang = recLang || navigator.language || 'en-US';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;
    let finalText = '';
    rec.onresult = (e) => {
      let text = '';
      for (let k = 0; k < e.results.length; k++) {
        const r = e.results[k]!;
        text += r[0].transcript;
        if (r.isFinal) finalText = text;
      }
      setHeard(text);
    };
    rec.onerror = (e) => {
      if (e.error === 'aborted') return;
      if (navigator.onLine === false) {
        setError(tr('voice.offline'));
        return;
      }
      const key =
        e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? 'voice.notAllowed'
          : e.error === 'no-speech'
            ? 'voice.noSpeech'
            : e.error === 'audio-capture'
              ? 'voice.noMic'
              : e.error === 'network'
                ? 'voice.offline'
                : 'voice.generic';
      setError(tr(key));
    };
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
      const text = finalText.trim();
      if (text) onTextRef.current(text);
    };
    setError(null);
    setHeard('');
    setListening(true);
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      recRef.current = null;
      setListening(false);
      setError(tr('voice.busy'));
    }
  }, []);

  const stop = useCallback(() => recRef.current?.stop(), []);

  return { supported, listening, heard, error, start, stop };
}
