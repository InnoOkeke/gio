import { useMemo, useState } from 'react';
import { CONCEPTS } from '../../logo/quests.js';
import { localizeSource } from '../../logo/index.js';
import { composeSong, SONG_NOTES, songsFor, type DanceShape, type SongNote } from '../../logo/songs.js';
import type { Lang } from '../../i18n/types.js';
import { conceptText } from '../../i18n/content.js';
import { useLang, useT } from '../lang';
import type { AgeMode } from '../mode';
import { INSTRUMENTS, sound, type InstrumentId } from '../runtime/sound';
import { CloseIcon, MusicIcon, PlayIcon } from './icons';
import { Sheet } from './Sheet';

interface SongsDialogProps {
  mode: AgeMode;
  onPlay(code: string): void;
  onClose(): void;
}

const REPEATS = [2, 3, 4, 6, 8] as const;
const DANCES: DanceShape[] = ['square', 'star', 'spin', 'none'];
const PAD_ROWS: readonly { note: SongNote; hz: number }[] = [
  { note: 'C5', hz: 523.25 },
  { note: 'G', hz: 392.0 },
  { note: 'E', hz: 329.63 },
  { note: 'C', hz: 261.63 },
];

const BAND_COPY: Record<
  Lang,
  {
    instrumentLabel: string;
    instruments: Record<InstrumentId, string>;
    tabPad: string;
    padHelp: string;
    clearPad: string;
    playPad: string;
    stepPrefix: string;
  }
> = {
  en: {
    instrumentLabel: 'Gio Band instrument',
    instruments: { piano: 'Piano', marimba: 'Marimba', synth: 'Synth', drums: 'Drums' },
    tabPad: 'Beat pad',
    padHelp: 'Tap squares to build a 4-beat pattern — empty columns add a rest!',
    clearPad: 'Clear pad',
    playPad: 'Play pattern in Studio',
    stepPrefix: 'Beat',
  },
  pcm: {
    instrumentLabel: 'Gio Band instrument',
    instruments: { piano: 'Piano', marimba: 'Marimba', synth: 'Synth', drums: 'Drums' },
    tabPad: 'Beat pad',
    padHelp: 'Tap box dem take arrange 4-beat tune — empty box go put rest!',
    clearPad: 'Clear pad',
    playPad: 'Play pattern for Studio',
    stepPrefix: 'Beat',
  },
  fr: {
    instrumentLabel: 'Instrument Gio Band',
    instruments: { piano: 'Piano', marimba: 'Marimba', synth: 'Synthe', drums: 'Batterie' },
    tabPad: 'Boite a rythmes',
    padHelp: 'Touche les cases pour creer un motif a 4 temps !',
    clearPad: 'Effacer',
    playPad: 'Jouer dans le Studio',
    stepPrefix: 'Temps',
  },
  es: {
    instrumentLabel: 'Instrumento Gio Band',
    instruments: { piano: 'Piano', marimba: 'Marimba', synth: 'Sinte', drums: 'Bateria' },
    tabPad: 'Pad ritmico',
    padHelp: 'Toca los cuadros para crear un patron de 4 tiempos!',
    clearPad: 'Borrar pad',
    playPad: 'Tocar en Estudio',
    stepPrefix: 'Pulso',
  },
};

/** Offline Coding songs, selectable instruments, loop composer, and 4x4 beat pad. */
export default function SongsDialog({ mode, onPlay, onClose }: SongsDialogProps) {
  const t = useT();
  const { lang } = useLang();
  const band = BAND_COPY[lang] ?? BAND_COPY.en;

  const [tab, setTab] = useState<'songs' | 'compose' | 'pad'>('songs');
  const [instrument, setInstrument] = useState<InstrumentId>(() => sound.instrument);
  const [notes, setNotes] = useState<SongNote[]>(['C', 'E', 'G', 'C5']);
  const [repeats, setRepeats] = useState<number>(4);
  const [dance, setDance] = useState<DanceShape>('square');
  const [grid, setGrid] = useState<(number | null)[]>([3, 2, 1, 0]);

  const songs = useMemo(() => songsFor(mode), [mode]);
  const composed = useMemo(
    () => localizeSource(composeSong(notes, repeats, dance, mode === 'little'), lang),
    [notes, repeats, dance, mode, lang],
  );
  const padNotes = useMemo<SongNote[]>(
    () => grid.map((row) => (row === null ? 'R' : PAD_ROWS[row]!.note)),
    [grid],
  );
  const padCode = useMemo(
    () => localizeSource(composeSong(padNotes, 2, 'spin', mode === 'little'), lang),
    [padNotes, mode, lang],
  );

  const chooseInstrument = (id: InstrumentId) => {
    sound.instrument = id;
    setInstrument(id);
    sound.preview(392);
  };

  const toggleCell = (row: number, col: number) => {
    setGrid((prev) => prev.map((v, i) => (i === col ? (v === row ? null : row) : v)));
    sound.preview(PAD_ROWS[row]!.hz);
  };

  const pickSong = (rawCode: string) => {
    const code = localizeSource(rawCode, lang);
    onClose();
    onPlay(code);
  };

  return (
    <Sheet open variant="sheet" labelledBy="songs-title" onClose={onClose}>
      <div className="flex flex-col gap-4 px-5 pb-3 pt-1 sm:p-5">
        <div className="flex items-center justify-between gap-3" data-sheet-header>
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[#ece6ff] text-[#5b36c4]" aria-hidden="true">
              <MusicIcon size={24} />
            </span>
            <div className="min-w-0">
              <h2 id="songs-title" className="m-0 text-[22px] font-black leading-tight text-ink">
                {t('fun.songs.title')}
              </h2>
              <p className="m-0 text-[14px] font-semibold text-ink-2">{t('fun.songs.intro')}</p>
            </div>
          </div>
          <button type="button" className="btn btn-quiet btn-icon min-h-[48px] min-w-[48px]" onClick={onClose} aria-label={t('btn.close')}>
            <CloseIcon />
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[14px] font-extrabold text-ink-2">{band.instrumentLabel}</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {INSTRUMENTS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={instrument === id}
                className={`btn min-h-[48px] ${instrument === id ? 'btn-primary' : 'btn-quiet'}`}
                onClick={() => chooseInstrument(id)}
              >
                {band.instruments[id]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('fun.songs.tabs')}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'songs'}
            className={`btn min-h-[48px] flex-1 ${tab === 'songs' ? 'btn-primary' : 'btn-quiet'}`}
            onClick={() => setTab('songs')}
          >
            {t('fun.songs.tabPlay')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'compose'}
            className={`btn min-h-[48px] flex-1 ${tab === 'compose' ? 'btn-primary' : 'btn-quiet'}`}
            onClick={() => setTab('compose')}
          >
            {t('fun.songs.tabCompose')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pad'}
            className={`btn min-h-[48px] flex-1 ${tab === 'pad' ? 'btn-primary' : 'btn-quiet'}`}
            onClick={() => setTab('pad')}
          >
            {band.tabPad}
          </button>
        </div>

        {tab === 'songs' && (
          <div className="grid gap-3">
            {songs.map((song) => {
              const concept = conceptText(song.concept, CONCEPTS[song.concept], lang).name;
              const localized = localizeSource(song.code, lang);
              return (
                <article key={song.id} className="rounded-[20px] bg-paper-3 p-4 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="m-0 text-[18px] font-black text-ink">{t(`fun.songs.item.${song.id}.title`)}</h3>
                    <span className="rounded-full bg-[#fff4cc] px-3 py-1 text-[14px] font-extrabold text-[#5a3b00]">{concept}</span>
                  </div>
                  <p className="m-0 text-[15px] font-semibold italic text-ink-2">
                    {t(`fun.songs.item.${song.id}.lyric`)}
                  </p>
                  <pre className="m-0 max-w-full overflow-x-auto rounded-[12px] bg-white px-3 py-2 font-mono text-[14px] font-bold text-ink">
                    {localized}
                  </pre>
                  <div>
                    <button type="button" className="btn btn-primary min-h-[48px] max-sm:w-full" onClick={() => pickSong(song.code)}>
                      <PlayIcon size={18} /> {t('fun.songs.playButton')}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {tab === 'compose' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-extrabold text-ink-2">{t('fun.songs.notesLabel')}</span>
              <div className="flex flex-wrap gap-2">
                {SONG_NOTES.map((note) => (
                  <button
                    key={note}
                    type="button"
                    className="btn btn-quiet min-h-[48px] min-w-[48px] font-mono font-black"
                    onClick={() => setNotes((prev) => (prev.length >= 16 ? prev : [...prev, note]))}
                  >
                    {note}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn btn-ghost min-h-[48px]"
                  onClick={() => setNotes((prev) => prev.slice(0, -1))}
                  disabled={notes.length === 0}
                >
                  {t('fun.songs.backNote')}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost min-h-[48px]"
                  onClick={() => setNotes([])}
                  disabled={notes.length === 0}
                >
                  {t('fun.songs.clearNotes')}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-extrabold text-ink-2">{t('fun.songs.repeatLabel')}</span>
              <div className="flex flex-wrap gap-2">
                {REPEATS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={repeats === r}
                    className={`btn min-h-[48px] min-w-[48px] tabular-nums ${repeats === r ? 'btn-primary' : 'btn-quiet'}`}
                    onClick={() => setRepeats(r)}
                  >
                    {`${r}\u00d7`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-extrabold text-ink-2">{t('fun.songs.danceLabel')}</span>
              <div className="flex flex-wrap gap-2">
                {DANCES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={dance === d}
                    className={`btn min-h-[48px] ${dance === d ? 'btn-primary' : 'btn-quiet'}`}
                    onClick={() => setDance(d)}
                  >
                    {t(`fun.songs.dance.${d}`)}
                  </button>
                ))}
              </div>
            </div>

            <pre className="m-0 max-w-full overflow-x-auto rounded-[14px] bg-paper-3 px-3.5 py-2.5 font-mono text-[14px] font-bold text-ink">
              {composed}
            </pre>

            <button
              type="button"
              className="btn btn-primary btn-lg w-full"
              onClick={() => {
                onClose();
                onPlay(composed);
              }}
            >
              <PlayIcon size={20} /> {t('fun.songs.playMine')}
            </button>
          </div>
        )}

        {tab === 'pad' && (
          <div className="flex flex-col gap-4">
            <p className="m-0 text-[14px] font-semibold text-ink-2">{band.padHelp}</p>
            <div className="grid grid-cols-5 gap-2 items-center">
              <span />
              {[1, 2, 3, 4].map((step) => (
                <span key={step} className="text-center text-[14px] font-extrabold text-ink-2">
                  {band.stepPrefix} {step}
                </span>
              ))}
              {PAD_ROWS.map((row, rIdx) => (
                <div key={row.note} className="contents">
                  <span className="font-mono text-[15px] font-black text-ink">{row.note}</span>
                  {[0, 1, 2, 3].map((col) => {
                    const active = grid[col] === rIdx;
                    return (
                      <button
                        key={col}
                        type="button"
                        aria-pressed={active}
                        aria-label={`${row.note} ${band.stepPrefix} ${col + 1}`}
                        className={`btn min-h-[48px] px-0 ${active ? 'btn-primary' : 'btn-quiet'}`}
                        onClick={() => toggleCell(rIdx, col)}
                      >
                        {row.note}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <pre className="m-0 max-w-full overflow-x-auto rounded-[14px] bg-paper-3 px-3.5 py-2.5 font-mono text-[14px] font-bold text-ink">
              {padCode}
            </pre>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-ghost min-h-[48px]"
                onClick={() => setGrid([null, null, null, null])}
              >
                {band.clearPad}
              </button>
              <button
                type="button"
                className="btn btn-primary min-h-[48px] flex-1"
                onClick={() => {
                  onClose();
                  onPlay(padCode);
                }}
              >
                <PlayIcon size={18} />
                <span>{band.playPad}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}
