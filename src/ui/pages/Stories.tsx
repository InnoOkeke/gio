import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  STORY_BOOKS,
  STORY_PAGES,
  storyBookById,
  storyPagesFor,
} from '../../logo/stories.js';
import { Wordmark } from '../components/GioMark';
import { LanguageButton } from '../components/LanguageButton';
import { StoryScene } from '../components/StoryScene';
import { BookOpenIcon, CheckIcon, SpeakerIcon } from '../components/icons';
import { useLang, useT } from '../lang';
import { useMode, type AgeMode } from '../mode';
import { useReadAloud } from '../speech';
import { readStories } from '../stories/state';

/**
 * Story adventures: four illustrated interactive storybooks where every chapter page turns
 * into a coding puzzle for Gio, with offline read-aloud support.
 */
export default function Stories() {
  const [params] = useSearchParams();
  const initialBook = storyBookById(params.get('book') ?? '')?.id ?? STORY_BOOKS[0]!.id;
  const initialPageIdx = Math.max(0, Number.parseInt(params.get('page') ?? '0', 10) || 0);

  const { mode: chosen } = useMode();
  const [viewMode, setViewMode] = useState<AgeMode>(chosen ?? 'coder');
  const [bookId, setBookId] = useState(initialBook);
  const [pageIdx, setPageIdx] = useState(initialPageIdx);
  const [reading, setReading] = useState(false);

  const t = useT();
  const { lang } = useLang();
  const store = useMemo(() => readStories(), []);
  const readAloud = useReadAloud(true, lang);

  const selectedBook = storyBookById(bookId) ?? STORY_BOOKS[0]!;
  const pages = storyPagesFor(selectedBook, viewMode);
  const activePage = pages[Math.min(pageIdx, pages.length - 1)] ?? pages[0]!;
  const bookText = selectedBook.text[lang] ?? selectedBook.text.en;
  const pageText = activePage.text[lang] ?? activePage.text.en;

  const totals = useMemo(() => {
    const visible = STORY_PAGES.filter((p) => viewMode === 'coder' || p.audience === 'both');
    return {
      done: visible.filter((p) => store.solved[p.id] !== undefined).length,
      total: visible.length,
    };
  }, [viewMode, store.solved]);

  useEffect(() => {
    setReading(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [bookId, pageIdx, lang, viewMode]);

  const toggleRead = () => {
    if (reading) {
      setReading(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }
    readAloud.speak(`${pageText.title}. ${pageText.narrative} ${pageText.goal}`, true);
    setReading(true);
  };

  return (
    <div className="safe-page h-full overflow-y-auto flex items-start justify-center [--page-pad:12px] sm:[--page-pad:24px]">
      <main className="w-full max-w-[1360px] min-w-0 flex flex-col gap-5 break-words">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Wordmark />
          <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
            <LanguageButton className="btn btn-quiet min-h-[48px]" />
            <Link to="/" className="btn btn-primary min-h-[48px] max-sm:flex-1">
              {t('btn.backToDrawing')}
            </Link>
          </div>
        </div>

        <section className="panel p-5 sm:p-8 flex flex-col gap-5" aria-labelledby="stories-title">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-[#ffedd5] text-[#c2410c]" aria-hidden="true">
                <BookOpenIcon size={26} />
              </span>
              <div className="min-w-0 flex flex-col gap-1">
                <span className="eyebrow">{t('stories.eyebrow')}</span>
                <h1 id="stories-title" className="m-0 text-[28px] sm:text-[32px] font-black leading-tight text-ink">
                  {t('stories.title')}
                </h1>
                <p className="m-0 text-[16px] font-semibold text-ink-2">{t('stories.intro')}</p>
              </div>
            </div>
            <span className="rounded-full bg-[#fff4cc] px-4 py-2 text-[15px] font-black text-[#5a3b00] tabular-nums shrink-0">
              {t('stories.progress', { done: totals.done, total: totals.total })}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('stories.viewMode')}>
            {(['little', 'coder'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={viewMode === m}
                className={`btn min-h-[48px] ${viewMode === m ? 'btn-primary' : 'btn-quiet'}`}
                onClick={() => {
                  setViewMode(m);
                  setPageIdx(0);
                }}
              >
                {t(`mode.${m}`)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3" role="group" aria-label={t('stories.title')}>
            {STORY_BOOKS.map((b) => {
              const bt = b.text[lang] ?? b.text.en;
              const bookPages = storyPagesFor(b, viewMode);
              const done = bookPages.filter((p) => store.solved[p.id] !== undefined).length;
              const active = b.id === selectedBook.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setBookId(b.id);
                    setPageIdx(0);
                  }}
                  className={`text-left rounded-[20px] p-4 border-2 transition cursor-pointer flex flex-col gap-1 min-h-[48px] ${
                    active ? 'border-[#0b7a4f] bg-white shadow-[var(--shadow-1)]' : 'border-transparent bg-paper-3'
                  }`}
                  style={{ borderTopWidth: '4px', borderTopColor: b.color }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[17px] font-black text-ink">{bt.title}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[14px] font-black text-ink tabular-nums">
                      {done}/{bookPages.length}
                    </span>
                  </div>
                  <span className="text-[14px] font-semibold text-ink-2">{bt.subtitle}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section
          className="panel p-5 sm:p-7 flex flex-col gap-4 border-t-4"
          style={{ borderTopColor: selectedBook.color }}
          aria-labelledby="story-chapter-title"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="story-chapter-title" className="m-0 text-[22px] font-black text-ink">
              {bookText.title}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {pages.map((p, idx) => {
                const isSolved = store.solved[p.id] !== undefined;
                const current = p.id === activePage.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={current}
                    className={`btn min-h-[48px] ${current ? 'btn-primary' : 'btn-quiet'}`}
                    onClick={() => setPageIdx(idx)}
                  >
                    {isSolved && <CheckIcon size={16} />}
                    {t('stories.pageLabel', { n: idx + 1 })}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-4 items-start">
            <StoryScene bookId={selectedBook.id} pageIndex={activePage.pageIndex} />

            <div className="flex flex-col gap-4 min-w-0">
              <div className="rounded-[20px] p-4 sm:p-5 flex flex-col gap-3" style={{ background: selectedBook.tint }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[19px] font-black text-ink">{pageText.title}</span>
                  {readAloud.supported && (
                    <button type="button" className="btn btn-quiet min-h-[48px]" onClick={toggleRead}>
                      <SpeakerIcon size={18} />
                      {reading ? t('stories.stopReading') : t('stories.readAloud')}
                    </button>
                  )}
                </div>
                <p className="m-0 text-[16px] sm:text-[18px] font-bold leading-relaxed text-ink">{pageText.narrative}</p>
              </div>

              <div className="rounded-[20px] bg-paper-3 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[16px] font-black text-ink">{pageText.goal}</span>
                    {store.solved[activePage.id] && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#e1f7ec] px-3 py-1 text-[14px] font-black text-[#08603e]">
                        <CheckIcon size={15} /> {t('stories.doneBadge')}
                      </span>
                    )}
                  </div>
                </div>
                <Link
                  to={`/?story=${activePage.id}&mode=${viewMode}`}
                  className="btn btn-primary min-h-[48px] shrink-0 max-sm:w-full"
                >
                  {t('stories.tryPage')}
                </Link>
              </div>
            </div>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-1 pb-6 text-[14px] font-semibold text-ink-3">
          <span>{t('stories.footer')}</span>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/mathland" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.mathland')}
            </Link>
            <Link to="/seasonal" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.seasonal')}
            </Link>
            <Link to="/parents" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.parents')}
            </Link>
            <Link to="/privacy" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('studio.privacy')}
            </Link>
            <Link to="/" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('btn.backToDrawing')}
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
