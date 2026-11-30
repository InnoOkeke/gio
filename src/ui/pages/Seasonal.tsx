import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  activeSeason,
  orderedSeasons,
  SEASONAL_CHALLENGES,
  seasonalChallengesFor,
} from '../../logo/seasonal.js';
import { Wordmark } from '../components/GioMark';
import { LanguageButton } from '../components/LanguageButton';
import { TurtleSprite } from '../components/TurtleSprite';
import { CheckIcon, SparklesIcon } from '../components/icons';
import { useOutfit } from '../gio/outfit';
import { useT } from '../lang';
import { useMode, type AgeMode } from '../mode';

/**
 * Seasonal events: limited-time coding stages (Spooky Season, Festive Winter, Eid Lanterns,
 * Independence Day) and wearable SVG outfits for Gio. 100% offline.
 */
export default function Seasonal() {
  const { mode: chosen } = useMode();
  const [viewMode, setViewMode] = useState<AgeMode>(chosen ?? 'coder');
  const t = useT();
  const { store, worn, unlocked, wear } = useOutfit();
  const today = useMemo(() => new Date(), []);
  const live = useMemo(() => activeSeason(today), [today]);
  const seasons = useMemo(() => orderedSeasons(today), [today]);

  const totalDone = useMemo(() => {
    const visible = SEASONAL_CHALLENGES.filter((c) => viewMode === 'coder' || c.audience === 'both');
    return {
      done: visible.filter((c) => store.solved[c.id] !== undefined).length,
      total: visible.length,
    };
  }, [viewMode, store.solved]);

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

        <section className="panel p-5 sm:p-8 flex flex-col gap-5" aria-labelledby="seasonal-title">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-[#f3e8ff] text-[#6d28d9]" aria-hidden="true">
                <SparklesIcon size={26} />
              </span>
              <div className="min-w-0 flex flex-col gap-1">
                <span className="eyebrow">{t('seasonal.eyebrow')}</span>
                <h1 id="seasonal-title" className="m-0 text-[28px] sm:text-[32px] font-black leading-tight text-ink">
                  {t('seasonal.title')}
                </h1>
                <p className="m-0 text-[16px] font-semibold text-ink-2">{t('seasonal.intro')}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-[20px] bg-paper-3 px-4 py-2.5 shrink-0">
              <div className="w-14 h-14 shrink-0">
                <TurtleSprite mood={worn ? 'happy' : 'idle'} />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[14px] font-black text-ink tabular-nums">
                  {t('seasonal.unlockedCount', { done: unlocked.length, total: seasons.length })}
                </span>
                <span className="text-[14px] font-bold text-ink-2 tabular-nums">
                  {t('seasonal.progress', { done: totalDone.done, total: totalDone.total })}
                </span>
                {worn && (
                  <button type="button" className="btn btn-quiet min-h-[48px]" onClick={() => wear(null)}>
                    {t('seasonal.takeOffBtn')}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('seasonal.viewMode')}>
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
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {seasons.map((season) => {
            const challenges = seasonalChallengesFor(season.id, viewMode);
            const isUnlocked = unlocked.includes(season.id);
            const isWearing = worn === season.id;
            const isLive = live === season.id;
            return (
              <section
                key={season.id}
                className="panel p-5 flex flex-col gap-4 border-t-4"
                style={{ borderTopColor: season.color }}
                aria-labelledby={`season-${season.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 id={`season-${season.id}`} className="m-0 text-[20px] font-black leading-tight text-ink">
                        {t(`seasonal.s.${season.id}.title`)}
                      </h2>
                      {isLive && (
                        <span className="rounded-full bg-[#fff4cc] px-2.5 py-0.5 text-[14px] font-black text-[#5a3b00]">
                          {t('seasonal.liveNow')}
                        </span>
                      )}
                    </div>
                    <p className="m-0 text-[15px] font-semibold text-ink-2">{t(`seasonal.s.${season.id}.desc`)}</p>
                  </div>
                  <span className="rounded-full bg-paper-3 px-3 py-1 text-[14px] font-bold text-ink-2 shrink-0">
                    {season.dates}
                  </span>
                </div>

                <div
                  className="rounded-[18px] p-3.5 flex flex-wrap items-center justify-between gap-3"
                  style={{ background: season.tint }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-16 h-16 shrink-0">
                      <TurtleSprite mood={isUnlocked ? 'happy' : 'idle'} outfit={season.id} />
                    </div>
                    <div className="min-w-0 flex flex-col gap-0.5">
                      <span className="text-[16px] font-black text-ink">
                        {t(`seasonal.s.${season.id}.outfit`)}
                      </span>
                      {!isUnlocked && (
                        <span className="text-[14px] font-bold text-ink-2">{t('seasonal.lockedOutfit')}</span>
                      )}
                    </div>
                  </div>
                  {isUnlocked && (
                    <button
                      type="button"
                      aria-pressed={isWearing}
                      className={`btn min-h-[48px] ${isWearing ? 'btn-primary' : 'btn-quiet'}`}
                      onClick={() => wear(isWearing ? null : season.id)}
                    >
                      {isWearing ? t('seasonal.wearingBtn') : t('seasonal.wearBtn')}
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-2.5">
                  {challenges.map((c) => {
                    const solved = store.solved[c.id] !== undefined;
                    return (
                      <div key={c.id} className="rounded-[18px] bg-paper-3 p-3.5 flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[16px] font-black text-ink">{t(`seasonal.c.${c.id}.title`)}</span>
                          {solved && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e1f7ec] px-3 py-1 text-[14px] font-black text-[#08603e]">
                              <CheckIcon size={16} /> {t('seasonal.solvedBadge')}
                            </span>
                          )}
                        </div>
                        <p className="m-0 text-[14px] font-semibold text-ink-2">{t(`seasonal.c.${c.id}.goal`)}</p>
                        <div className="flex justify-end">
                          <Link
                            to={`/?season=${c.id}&mode=${viewMode}`}
                            className="btn btn-quiet min-h-[48px] max-sm:flex-1"
                          >
                            {t('seasonal.tryBtn')}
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
          <span>{t('seasonal.footer')}</span>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/stories" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.stories')}
            </Link>
            <Link to="/mathland" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.mathland')}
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
