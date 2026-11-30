import { useT } from '../lang';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useIsCompact } from '../responsive/useMedia';
import { BookOpenIcon, CompassIcon, CrayonIcon, DownloadIcon, MicIcon, MovieIcon, MusicIcon, ResetIcon, SaveIcon, ShapesIcon, SparklesIcon, StickerIcon, TrophyIcon, UsersIcon } from './icons';
import { Sheet } from './Sheet';

interface ExportMenuProps {
  /** Nothing has been drawn yet. */
  empty: boolean;
  /** Little Turtles get simpler words. */
  little: boolean;
  onPicture(): void;
  onMovie(): void;
  onDrawingFile(): void;
  /** Open the printable colouring page. */
  onColouring(): void;
  /** Make a WhatsApp sticker of the drawing and share or save it. */
  onSticker(): void;
  /** Open today's Daily Turtle Puzzle. */
  onDaily(): void;
  /** Today's puzzle is already solved on this device. */
  dailySolved: boolean;
  /** Open Coding songs (play musical loops & compose). */
  onSongs(): void;
  /** Start Take-turns two-player drawing mode. */
  onTurns(): void;
  /** Open Mathland curriculum units. */
  onMathland(): void;
  /** Open Seasonal events stages and Gio outfits. */
  onSeasonal(): void;
  /** Open Story adventures interactive chapters. */
  onStories(): void;
  /** Open Talk with Gio voice & chat companion. */
  onTalk(): void;
  /** Save drawing to local Sketchbook wall. */
  onSaveSketchbook(): void;
  /** Open Stage studio tools (backdrops, stamps, protractor). */
  onDecor(): void;
  /** Turn drawing into a friend puzzle link. */
  onPuzzleMaker(): void;
  /** Open local drawing snapshot history. */
  onHistory(): void;
}

interface Row {
  id: string;
  title: string;
  help: string;
  tile: string;
  icon: ReactNode;
  run(): void;
  /** Works with nothing drawn yet. */
  always?: boolean;
}

/** One "Picture" button that opens the ways to keep a drawing: picture, movie, drawing file and colouring page. */
export function ExportMenu({ empty, little, onPicture, onMovie, onDrawingFile, onColouring, onSticker, onDaily, dailySolved, onSongs, onTurns, onMathland, onSeasonal, onStories, onTalk, onSaveSketchbook, onDecor, onPuzzleMaker, onHistory }: ExportMenuProps) {
  const t = useT();
  const compact = useIsCompact();
  const [open, setOpen] = useState(false);
  /** Tablets: the menu opens above the button, or below it when there is no room above. */
  const [below, setBelow] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const close = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => buttonRef.current?.focus(), 0);
  }, []);

  useLayoutEffect(() => {
    if (!open || compact) return setBelow(false);
    const place = () => {
      const button = buttonRef.current?.getBoundingClientRect();
      const panel = panelRef.current?.getBoundingClientRect();
      if (button && panel && window.innerWidth >= 600) {
        setBelow(button.top - panel.height - 10 < 8 && button.bottom + panel.height + 10 <= window.innerHeight);
      }
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open, compact]);

  useEffect(() => {
    if (!open || compact) return;
    panelRef.current?.querySelector<HTMLElement>('.save-row')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }
      const rows = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('button') ?? []).filter((b) => b.offsetParent !== null);
      if (!rows.length) return;
      const at = rows.indexOf(document.activeElement as HTMLElement);
      if (e.key === 'Tab') {
        // Keep focus inside the menu while it is open.
        const next = e.shiftKey ? at - 1 : at + 1;
        e.preventDefault();
        rows[(next + rows.length) % rows.length]!.focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const next = e.key === 'ArrowDown' ? at + 1 : at - 1;
        rows[(next + rows.length) % rows.length]!.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, compact, close]);

  const reason = t('export.reason');
  const rows: Row[] = [
    {
      id: 'picture',
      title: t('btn.picture'),
      help: t('export.picture.help'),
      tile: 'bg-[var(--sky-soft)] text-[#0b4f86]',
      icon: <DownloadIcon size={24} />,
      run: onPicture,
    },
    {
      id: 'movie',
      title: t('export.movie.title'),
      help: t('export.movie.help'),
      tile: 'bg-[var(--sun-soft)] text-[#8a5a00]',
      icon: <MovieIcon size={24} />,
      run: onMovie,
    },
    {
      id: 'file',
      title: t('export.file.title'),
      help: little ? t('export.file.helpLittle') : t('export.file.help'),
      tile: 'bg-[var(--green-soft)] text-[var(--green-ink)]',
      icon: <ShapesIcon size={24} />,
      run: onDrawingFile,
    },
    {
      id: 'colouring',
      title: t('fun.colouring.row'),
      help: little ? t('fun.colouring.rowHelpLittle') : t('fun.colouring.rowHelp'),
      tile: 'bg-[#fde7f0] text-[#a3245a]',
      icon: <CrayonIcon size={24} />,
      run: onColouring,
    },
    {
      id: 'sticker',
      title: t('fun.sticker.row'),
      help: little ? t('fun.sticker.rowHelpLittle') : t('fun.sticker.rowHelp'),
      tile: 'bg-[#dcf7e3] text-[#12663a]',
      icon: <StickerIcon size={24} />,
      run: onSticker,
    },
    {
      id: 'daily',
      title: t('fun.daily.row'),
      help: dailySolved ? t('fun.daily.rowSolved') : little ? t('fun.daily.rowHelpLittle') : t('fun.daily.rowHelp'),
      tile: 'bg-[#ece6ff] text-[#5b36c4]',
      icon: <TrophyIcon size={24} />,
      run: onDaily,
      always: true,
    },
    {
      id: 'songs',
      title: t('fun.songs.row'),
      help: t('fun.songs.rowHelp'),
      tile: 'bg-[#e7f7ef] text-[#0b7a4f]',
      icon: <MusicIcon size={24} />,
      run: onSongs,
      always: true,
    },
    {
      id: 'turns',
      title: t('fun.turns.row'),
      help: t('fun.turns.rowHelp'),
      tile: 'bg-[#fff4cc] text-[#8a5a00]',
      icon: <UsersIcon size={24} />,
      run: onTurns,
      always: true,
    },
    {
      id: 'mathland',
      title: t('mathland.row'),
      help: t('mathland.rowHelp'),
      tile: 'bg-[#e1f7ec] text-[#0b7a4f]',
      icon: <CompassIcon size={24} />,
      run: onMathland,
      always: true,
    },
    {
      id: 'seasonal',
      title: t('seasonal.row'),
      help: t('seasonal.rowHelp'),
      tile: 'bg-[#f3e8ff] text-[#6d28d9]',
      icon: <SparklesIcon size={24} />,
      run: onSeasonal,
      always: true,
    },
    {
      id: 'stories',
      title: t('stories.row'),
      help: t('stories.rowHelp'),
      tile: 'bg-[#ffedd5] text-[#c2410c]',
      icon: <BookOpenIcon size={24} />,
      run: onStories,
      always: true,
    },
    {
      id: 'talk',
      title: t('talk.row'),
      help: t('talk.rowHelp'),
      tile: 'bg-[#e0f2fe] text-[#0369a1]',
      icon: <MicIcon size={24} />,
      run: onTalk,
      always: true,
    },
    {
      id: 'sketchbook',
      title: t('export.sketchbook.row'),
      help: t('export.sketchbook.help'),
      tile: 'bg-[#fff4cc] text-[#8a5a00]',
      icon: <SaveIcon size={24} />,
      run: onSaveSketchbook,
    },
    {
      id: 'decor',
      title: t('export.decor.row'),
      help: t('export.decor.help'),
      tile: 'bg-[#e1f7ec] text-[#0b7a4f]',
      icon: <SparklesIcon size={24} />,
      run: onDecor,
      always: true,
    },
    {
      id: 'puzzle',
      title: t('export.puzzle.row'),
      help: t('export.puzzle.help'),
      tile: 'bg-[#e3f2ff] text-[#0b4f86]',
      icon: <TrophyIcon size={24} />,
      run: onPuzzleMaker,
    },
    {
      id: 'history',
      title: t('export.history.row'),
      help: t('export.history.help'),
      tile: 'bg-[#f2eee4] text-[#44554c]',
      icon: <ResetIcon size={24} />,
      run: onHistory,
      always: true,
    },
  ];

  const pick = (row: Row) => {
    if (empty && !row.always) return;
    close();
    row.run();
  };

  const menuContent = (
    <>
      <div className="mb-2 flex items-center justify-between gap-2" data-sheet-header>
        <h2 id={titleId} className="m-0 px-3 pt-1 pb-1 text-[15px] font-black text-ink-2">
          {t('export.save')}
        </h2>
        <button type="button" className="btn btn-quiet min-h-[48px]" onClick={close}>
          {t('btn.close')}
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <button
            key={row.id}
            type="button"
            className="save-row"
            data-export={row.id}
            aria-disabled={empty && !row.always}
            onClick={() => pick(row)}
          >
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[14px] ${row.tile}`}>{row.icon}</span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[17px] font-black leading-tight">{row.title}</span>
              <span className="text-[14px] font-semibold leading-tight text-ink-2">{empty && !row.always ? reason : row.help}</span>
            </span>
          </button>
        ))}
      </div>
    </>
  );

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        className="btn btn-quiet min-h-[48px]"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <DownloadIcon /> <span className="export-label">{t('btn.picture')}</span>
      </button>
      {open && compact && createPortal(
        <Sheet open={open} variant="sheet" labelledBy={titleId} onClose={close} className="save-panel">
          <div className="px-3 pb-2">{menuContent}</div>
        </Sheet>,
        document.body,
      )}
      {open && !compact && (
        <>
          <div
            className="fixed inset-0 z-40 bg-transparent save-fade"
            onClick={close}
            aria-hidden="true"
          />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={`z-50 bg-[var(--surface)] shadow-[var(--shadow-3)] border border-line p-2 save-panel
              absolute right-0 ${below ? 'top-[calc(100%+10px)]' : 'bottom-[calc(100%+10px)]'} w-[340px] max-h-[calc(var(--vvh,100dvh)-24px)] overflow-y-auto rounded-[24px]`}
          >
            {menuContent}
          </div>
        </>
      )}
    </div>
  );
}
