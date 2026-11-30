import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang, useT } from '../lang';
import type { GioMood } from '../gio/mood';
import type { AgeMode } from '../mode';
import { useReadAloud } from '../speech';
import { respondToTalk, talkGreeting } from '../talk/engine';
import { useVoice } from '../voice';
import { CloseIcon, MicIcon, PlayIcon, SpeakerIcon, SpeakerOffIcon } from './icons';
import { Sheet } from './Sheet';
import { TurtleSprite } from './TurtleSprite';

export interface TalkDialogProps {
  mode: AgeMode;
  code: string;
  quest?: { title: string; goal: string; hint: string } | null;
  online: boolean;
  onAppend(logo: string): void;
  onReplace(logo: string): void;
  onRun(): void;
  onClear(): void;
  onUndo(): void;
  onAskAi(prompt: string): void;
  onClose(): void;
}

interface ChatItem {
  who: 'gio' | 'kid';
  text: string;
}

/**
 * Talk with Gio: conversational voice & text companion where Gio greets, listens, praises
 * Logo constructs (REPEAT, TO, IF), draws spoken shapes, and delivers tutor hints out loud.
 */
export default function TalkDialog({
  mode,
  code,
  quest,
  online,
  onAppend,
  onReplace,
  onRun,
  onClear,
  onUndo,
  onAskAi,
  onClose,
}: TalkDialogProps) {
  const t = useT();
  const { lang } = useLang();
  const readAloud = useReadAloud(true, lang);
  const [autoSpeak, setAutoSpeak] = useState(true);

  const initial = useMemo(
    () => talkGreeting({ code, mode, lang, quest, hintStep: 0, online }),
    // Only seed opening turn on dialog open.
    [],
  );

  const [messages, setMessages] = useState<ChatItem[]>(() => [{ who: 'gio', text: initial.reply }]);
  const [gioMood, setGioMood] = useState<GioMood>(initial.mood);
  const [hintStep, setHintStep] = useState<number>(initial.nextHintStep);
  const [followUps, setFollowUps] = useState<readonly string[]>(initial.followUps);
  const [input, setInput] = useState('');

  const stateRef = useRef({ code, mode, lang, quest, hintStep, online, autoSpeak });
  stateRef.current = { code, mode, lang, quest, hintStep, online, autoSpeak };

  useEffect(() => {
    if (autoSpeak) readAloud.speak(initial.reply, true);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleUtterance = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const s = stateRef.current;
    const isOnline = s.online && (typeof navigator === 'undefined' || navigator.onLine !== false);
    const turn = respondToTalk(clean, {
      code: s.code,
      mode: s.mode,
      lang: s.lang,
      quest: s.quest,
      hintStep: s.hintStep,
      online: isOnline,
    });
    setMessages((prev) => [...prev, { who: 'kid', text: clean }, { who: 'gio', text: turn.reply }]);
    setGioMood(turn.mood);
    setHintStep(turn.nextHintStep);
    setFollowUps(turn.followUps);
    if (s.autoSpeak) readAloud.speak(turn.reply, true);

    switch (turn.action.kind) {
      case 'append':
        onAppend(turn.action.logo);
        break;
      case 'replace':
        onReplace(turn.action.logo);
        break;
      case 'run':
        onRun();
        break;
      case 'clear':
        onClear();
        break;
      case 'undo':
        onUndo();
        break;
      case 'ask-ai':
        onAskAi(turn.action.prompt);
        break;
      case 'none':
        break;
    }
  };

  const voice = useVoice(handleUtterance, lang);

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const txt = input;
    setInput('');
    handleUtterance(txt);
  };

  const toggleVoiceOut = () => {
    const next = !autoSpeak;
    setAutoSpeak(next);
    if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  return (
    <Sheet open variant="sheet" labelledBy="talk-title" onClose={onClose}>
      <div className="flex flex-col gap-4 px-5 pb-4 pt-1 sm:p-5">
        <div className="flex items-center justify-between gap-3" data-sheet-header>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-14 h-14 shrink-0">
              <TurtleSprite mood={gioMood} />
            </div>
            <div className="min-w-0">
              <h2 id="talk-title" className="m-0 text-[22px] font-black leading-tight text-ink">
                {t('talk.title')}
              </h2>
              <p className="m-0 text-[14px] font-semibold text-ink-2">{t('talk.subtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-pressed={autoSpeak}
              aria-label={t('stories.readAloud')}
              className="btn btn-quiet btn-icon min-h-[48px] min-w-[48px]"
              onClick={toggleVoiceOut}
            >
              {autoSpeak ? <SpeakerIcon /> : <SpeakerOffIcon />}
            </button>
            <button type="button" className="btn btn-quiet btn-icon min-h-[48px] min-w-[48px]" onClick={onClose} aria-label={t('btn.close')}>
              <CloseIcon />
            </button>
          </div>
        </div>

        <div className="max-h-[220px] overflow-y-auto rounded-[20px] bg-paper-3 p-3.5 flex flex-col gap-2.5">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[88%] rounded-[16px] px-3.5 py-2.5 text-[15px] font-bold leading-snug ${
                m.who === 'gio'
                  ? 'self-start bg-white text-ink shadow-[var(--shadow-1)]'
                  : 'self-end bg-[#e1f7ec] text-[#08603e]'
              }`}
            >
              {m.text}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {followUps.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="btn btn-quiet min-h-[48px] text-[14px]"
              onClick={() => handleUtterance(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>

        {voice.supported && (
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              className={`btn w-full min-h-[56px] text-[17px] ${voice.listening ? 'btn-magic' : 'btn-primary'}`}
              onClick={() => (voice.listening ? voice.stop() : voice.start())}
            >
              <MicIcon size={22} />
              {voice.listening ? t('talk.listening') : t('talk.tapToTalk')}
            </button>
            {voice.heard && <p className="m-0 text-center text-[14px] font-bold text-ink-2">“{voice.heard}”</p>}
            {voice.error && <p className="m-0 text-center text-[14px] font-bold text-[#b91c1c]">{voice.error}</p>}
          </div>
        )}

        <form onSubmit={submitForm} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('talk.inputPh')}
            aria-label={t('talk.inputPh')}
            className="min-h-[48px] min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-[16px] font-bold text-ink outline-none focus:border-[#12a36b]"
          />
          <button type="submit" className="btn btn-primary min-h-[48px]">
            <PlayIcon size={16} />
            {t('talk.send')}
          </button>
        </form>
      </div>
    </Sheet>
  );
}
