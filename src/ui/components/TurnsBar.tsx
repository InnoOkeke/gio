import { useMemo, useState, type FormEvent } from 'react';
import { useLang, useT } from '../lang';
import { quickTurnSnippets, validateOneTurn, type TurnsSession } from '../turns/state';
import { PlayIcon, UndoIcon, UsersIcon } from './icons';

interface TurnsBarProps {
  session: TurnsSession;
  little: boolean;
  onAddTurn(code: string): void;
  onUndo(): void;
  onRename(index: 0 | 1, name: string): void;
  onDone(): void;
}

/** Two-player offline turn bar: each child adds one command on their turn and watches the shared picture grow. */
export default function TurnsBar({ session, little, onAddTurn, onUndo, onRename, onDone }: TurnsBarProps) {
  const t = useT();
  const { lang } = useLang();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const snippets = useMemo(() => quickTurnSnippets(lang, little), [lang, little]);

  const p1 = session.players[0].trim() || t('fun.turns.playerDefault', { n: 1 });
  const p2 = session.players[1].trim() || t('fun.turns.playerDefault', { n: 2 });
  const activeName = session.turn === 1 ? p1 : p2;

  const submitCommand = (raw: string) => {
    const check = validateOneTurn(raw);
    if (!check.ok) {
      setError(
        check.reason === 'empty'
          ? t('fun.turns.errEmpty')
          : check.reason === 'multi'
            ? t('fun.turns.errMulti')
            : (check.message ?? t('fun.turns.errInvalid')),
      );
      return;
    }
    setError(null);
    setDraft('');
    onAddTurn(check.code);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitCommand(draft);
  };

  return (
    <section
      className="panel px-4 py-4 sm:px-6 flex flex-col gap-3 border-2"
      style={{ borderColor: session.turn === 1 ? '#0b7a4f' : '#7a4cf0' }}
      aria-labelledby="turns-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] text-white"
            style={{ background: session.turn === 1 ? '#0b7a4f' : '#7a4cf0' }}
            aria-hidden="true"
          >
            <UsersIcon size={22} />
          </span>
          <div className="min-w-0">
            <h2 id="turns-title" className="m-0 text-[18px] sm:text-[20px] font-black leading-tight text-ink">
              {t('fun.turns.turnHeading', { name: activeName })}
            </h2>
            <p className="m-0 text-[14px] font-semibold text-ink-2">
              {t('fun.turns.subtitle', { moves: session.moves.length })}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet min-h-[48px]" onClick={onUndo} disabled={session.moves.length === 0}>
            <UndoIcon size={18} /> {t('btn.undo')}
          </button>
          <button type="button" className="btn btn-ghost min-h-[48px]" onClick={onDone}>
            {t('fun.turns.done')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {([0, 1] as const).map((idx) => {
          const active = session.turn === idx + 1;
          return (
            <div
              key={idx}
              className="flex items-center gap-2 rounded-[14px] px-3 py-1.5"
              style={{ background: active ? (idx === 0 ? '#e1f7ec' : '#ece6ff') : 'var(--paper-3)' }}
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ background: idx === 0 ? '#0b7a4f' : '#7a4cf0' }}
                aria-hidden="true"
              />
              <label htmlFor={`turn-player-${idx + 1}`} className="sr-only">
                {t('fun.turns.playerDefault', { n: idx + 1 })}
              </label>
              <input
                id={`turn-player-${idx + 1}`}
                value={session.players[idx]}
                maxLength={20}
                onChange={(e) => onRename(idx, e.target.value)}
                placeholder={t('fun.turns.playerDefault', { n: idx + 1 })}
                className="min-h-[48px] min-w-0 flex-1 bg-transparent border-0 text-[15px] font-extrabold text-ink outline-none"
              />
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[14px] font-extrabold text-ink-2">{t('fun.turns.chipsLabel')}</span>
        <div className="flex flex-wrap gap-2">
          {snippets.map((snippet) => (
            <button
              key={snippet}
              type="button"
              className="btn btn-quiet min-h-[48px] font-mono text-[14px] font-black"
              onClick={() => submitCommand(snippet)}
            >
              {snippet}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
        <label htmlFor="turn-command-input" className="sr-only">
          {t('fun.turns.inputLabel')}
        </label>
        <input
          id="turn-command-input"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setError(null);
          }}
          placeholder={t('fun.turns.inputPh')}
          className="min-h-[48px] min-w-0 flex-1 max-sm:basis-full rounded-full border border-line bg-white px-4 font-mono text-[15px] font-bold text-ink outline-none focus:border-[#12a36b]"
        />
        <button type="submit" className="btn btn-primary min-h-[48px] max-sm:w-full">
          <PlayIcon size={18} /> {t('fun.turns.addBtn')}
        </button>
      </form>

      {error && (
        <p className="m-0 text-[14px] font-extrabold text-[#9b2419]" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
