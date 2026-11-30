import { useEffect, useState } from 'react';
import type { Lang } from '../../i18n/types.js';
import { useLang } from '../lang';
import { isBedtimeDue, readBedtime, setBedtimeMinutes, snoozeBedtime, type BedtimeState } from '../parents/bedtime';
import { TurtleSprite } from './TurtleSprite';

const COPY: Record<Lang, { title: string; body: string; snooze: string; goodnight: string }> = {
  en: {
    title: 'Time for a stretch!',
    body: 'Great coding today! Gio is ready for a cozy nap — your drawings stay right here for tomorrow.',
    snooze: '5 more min',
    goodnight: 'Goodnight Gio',
  },
  pcm: {
    title: 'Time don reach for rest!',
    body: 'You code well today! Gio wan sleep now — your drawings dey safe here till tomorrow.',
    snooze: '5 more min',
    goodnight: 'Goodnight Gio',
  },
  fr: {
    title: 'C est l heure d une pause !',
    body: 'Bravo pour tes dessins ! Gio va se reposer — tes creations t attendent bien au chaud pour demain.',
    snooze: '5 min de plus',
    goodnight: 'Bonne nuit Gio',
  },
  es: {
    title: 'Hora de descansar!',
    body: 'Gran trabajo hoy! Gio se va a dormir — tus dibujos se quedan guardados para manana.',
    snooze: '5 min mas',
    goodnight: 'Buenas noches Gio',
  },
};

export function BedtimeWatcher() {
  const { lang } = useLang();
  const [state, setState] = useState<BedtimeState>(() => (typeof window === 'undefined' ? { minutes: null, startedAt: null, snoozedUntil: null } : readBedtime()));
  const [due, setDue] = useState<boolean>(() => (typeof window === 'undefined' ? false : isBedtimeDue(readBedtime())));

  useEffect(() => {
    const refresh = () => {
      const s = readBedtime();
      setState(s);
      setDue(isBedtimeDue(s));
    };
    window.addEventListener('gio-bedtime-change', refresh);
    if (state.minutes === null) return () => window.removeEventListener('gio-bedtime-change', refresh);
    const id = window.setInterval(refresh, 20_000);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('gio-bedtime-change', refresh);
    };
  }, [state.minutes]);

  if (!due) return null;
  const copy = COPY[lang] ?? COPY.en;

  return (
    <aside
      role="dialog"
      aria-label={copy.title}
      className="no-print fixed bottom-4 right-4 z-40 max-w-[360px] rounded-[24px] border border-line bg-[var(--surface)] p-4 shadow-[var(--shadow-3)] flex flex-col gap-3"
    >
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 shrink-0 turtle is-calm" style={{ position: 'static', margin: 0 }} aria-hidden="true">
          <TurtleSprite mood="calm" />
        </div>
        <div className="min-w-0">
          <h3 className="m-0 text-[18px] font-black text-ink">{copy.title}</h3>
          <p className="m-0 text-[14px] font-semibold text-ink-2">{copy.body}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-quiet min-h-[48px] flex-1"
          onClick={() => {
            setState(snoozeBedtime(5));
            setDue(false);
          }}
        >
          {copy.snooze}
        </button>
        <button
          type="button"
          className="btn btn-primary min-h-[48px] flex-1"
          onClick={() => {
            setState(setBedtimeMinutes(null));
            setDue(false);
          }}
        >
          {copy.goodnight}
        </button>
      </div>
    </aside>
  );
}
