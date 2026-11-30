import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MATH_UNITS, mathChallengesFor, type CurriculumId } from '../../logo/mathland.js';
import { Wordmark } from '../components/GioMark';
import { LanguageButton } from '../components/LanguageButton';
import { CheckIcon, CompassIcon } from '../components/icons';
import { useT } from '../lang';
import { readMathland, unitProgress } from '../mathland/state';
import { useMode, type AgeMode } from '../mode';

type CurriculumFilter = 'all' | CurriculumId;
const CURRICULA: readonly CurriculumFilter[] = ['all', 'ng', 'uk', 'us'];

/**
 * Mathland: geometry, multiplication, symmetry, fractions, and coordinates taught through
 * Logo turtle challenges, aligned to Nigerian, UK, and US primary curricula. 100% offline.
 */
export default function Mathland() {
  const { mode: chosen } = useMode();
  const [viewMode, setViewMode] = useState<AgeMode>(chosen ?? 'coder');
  const [curriculum, setCurriculum] = useState<CurriculumFilter>('all');
  const t = useT();
  const store = useMemo(() => readMathland(), []);

  const units = useMemo(
    () =>
      MATH_UNITS.map((unit) => ({
        unit,
        challenges: mathChallengesFor(unit, viewMode),
        progress: unitProgress(unit, viewMode, store),
      })).filter((entry) => entry.challenges.length > 0),
    [viewMode, store],
  );

  const totals = useMemo(() => {
    const done = units.reduce((sum, u) => sum + u.progress.done, 0);
    const total = units.reduce((sum, u) => sum + u.progress.total, 0);
    return { done, total };
  }, [units]);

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

        <section className="panel p-5 sm:p-8 flex flex-col gap-5" aria-labelledby="mathland-title">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-[#e1f7ec] text-[#0b7a4f]" aria-hidden="true">
                <CompassIcon size={26} />
              </span>
              <div className="min-w-0 flex flex-col gap-1">
                <span className="eyebrow">{t('mathland.eyebrow')}</span>
                <h1 id="mathland-title" className="m-0 text-[28px] sm:text-[32px] font-black leading-tight text-ink">
                  {t('mathland.title')}
                </h1>
                <p className="m-0 text-[16px] font-semibold text-ink-2">{t('mathland.intro')}</p>
              </div>
            </div>
            <span className="rounded-full bg-[#fff4cc] px-4 py-2 text-[15px] font-black text-[#5a3b00] tabular-nums shrink-0">
              {t('mathland.progress', { done: totals.done, total: totals.total })}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('mathland.viewMode')}>
              {(['little', 'coder'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={viewMode === m}
                  className={`btn min-h-[48px] ${viewMode === m ? 'btn-primary' : 'btn-quiet'}`}
                  onClick={() => setViewMode(m)}
                >
                  {t(`mode.${m}`)}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('mathland.curriculumLabel')}>
              {CURRICULA.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={curriculum === c}
                  className={`btn min-h-[48px] ${curriculum === c ? 'btn-primary' : 'btn-quiet'}`}
                  onClick={() => setCurriculum(c)}
                >
                  {t(`mathland.curr.${c}`)}
                </button>
              ))}
            </div>
          </div>

          {viewMode === 'little' && (
            <p className="m-0 rounded-[16px] bg-paper-3 px-4 py-3 text-[15px] font-semibold text-ink-2">
              {t('mathland.littleNote')}
            </p>
          )}
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {units.map(({ unit, challenges, progress }) => {
            const tags =
              curriculum === 'all'
                ? [unit.curricula.ng, unit.curricula.uk, unit.curricula.us]
                : [unit.curricula[curriculum]];
            return (
              <section
                key={unit.id}
                className="panel p-5 flex flex-col gap-4 border-t-4"
                style={{ borderTopColor: unit.color }}
                aria-labelledby={`math-unit-${unit.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex flex-col gap-1">
                    <h2 id={`math-unit-${unit.id}`} className="m-0 text-[20px] font-black leading-tight text-ink">
                      {t(`mathland.u.${unit.id}.title`)}
                    </h2>
                    <p className="m-0 text-[15px] font-semibold text-ink-2">{t(`mathland.u.${unit.id}.desc`)}</p>
                  </div>
                  <span className="rounded-full bg-paper-3 px-3 py-1 text-[14px] font-black text-ink tabular-nums shrink-0">
                    {progress.done}/{progress.total}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-paper-3 px-3 py-1 text-[14px] font-bold text-ink-2">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="flex flex-col gap-2.5">
                  {challenges.map((c) => {
                    const solved = store.solved[c.id] !== undefined;
                    return (
                      <div key={c.id} className="rounded-[18px] bg-paper-3 p-3.5 flex flex-col gap-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[16px] font-black text-ink">{t(`mathland.c.${c.id}.title`)}</span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[14px] font-bold text-ink">
                            {c.formula}
                          </span>
                        </div>
                        <p className="m-0 text-[14px] font-semibold text-ink-2">{t(`mathland.c.${c.id}.goal`)}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {solved ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e1f7ec] px-3 py-1 text-[14px] font-black text-[#08603e]">
                              <CheckIcon size={16} /> {t('mathland.solvedBadge')}
                            </span>
                          ) : (
                            <span />
                          )}
                          <Link
                            to={`/?math=${c.id}&mode=${viewMode}`}
                            className="btn btn-quiet min-h-[48px] max-sm:flex-1"
                          >
                            {t('mathland.tryBtn')}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-1 pb-6 text-[14px] font-semibold text-ink-3">
          <span>{t('mathland.footer')}</span>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/stories" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.stories')}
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
