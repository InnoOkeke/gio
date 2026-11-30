import { puzzleNumber } from '../../logo/daily.js';
import type { DailyResults } from '../daily';
import { LEVELS, type RealmId } from '../../logo/adventure/index.js';
import { CONCEPTS, QUESTS, type Concept } from '../../logo/quests.js';
import { localizeSource } from '../../logo/index.js';
import { conceptText } from '../../i18n/content.js';
import { pluralIn, translator, type Lang } from '../../i18n/index.js';
import type { AgeMode } from '../mode';
import type { AdventureState } from '../adventure/state';
import { addDays, dayDiff, isDateKey, type RewardsState } from '../gio/rewards';
import { islandOf } from '../path/islands';
import type { PathState } from '../path/state';

export { PARENTS_KEY, addDrawing, emptyParentLog, parseParentLog, readParentLog, recordDrawing } from './log';
export type { ParentLog } from './log';
import type { ParentLog } from './log';

const QUEST_BY_ID = new Map(QUESTS.map((q) => [q.id, q] as const));
const LEVEL_BY_ID = new Map(LEVELS.map((l) => [l.id, l] as const));

const REALM_CONCEPT: Record<RealmId, Concept> = {
  maze: 'moves',
  woods: 'loops',
  river: 'decisions',
  swamp: 'debugging',
  cave: 'functions',
  hills: 'variables',
  castle: 'recursion',
};

function inLastWeek(date: string, today: string): boolean {
  if (!isDateKey(date) || !isDateKey(today)) return false;
  const diff = dayDiff(date, today);
  return diff >= 0 && diff <= 6;
}

function puzzleDayFromKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return puzzleNumber({ year: y!, month: m!, day: d! });
}

export interface WeekDaySummary {
  date: string;
  active: boolean;
  drawings: number;
  isToday: boolean;
}

export interface WeeklySummary {
  daysActive: number;
  drawingsCount: number;
  questsSolved: number;
  adventureWon: number;
  dailySolved: number;
  conceptIds: Concept[];
  conceptsThisWeek: string[];
  allTimeQuests: number;
  allTimeAdventure: number;
  totalDays: number;
  weekDays: WeekDaySummary[];
  headline: string;
  shareSummary: string;
}

export interface SummaryInput {
  rewards: RewardsState;
  path: PathState;
  adventure: AdventureState;
  daily: DailyResults;
  parentLog: ParentLog;
  today: string;
  mode: AgeMode;
  lang: Lang;
  name?: string;
}

function joinList(items: readonly string[], andWord: string): string {
  if (items.length <= 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]}${andWord}${items[1]}`;
  return `${items.slice(0, -1).join(', ')}${andWord}${items[items.length - 1]}`;
}

/** Build the 7-day learning summary shown on the Parents page. */
export function buildWeeklySummary(input: SummaryInput): WeeklySummary {
  const { rewards, path, adventure, daily, parentLog, today, lang, name } = input;
  const t = translator(lang);
  const activeDates = new Set<string>();
  const conceptOrder: Concept[] = [];
  const addConcept = (c: Concept) => {
    if (!conceptOrder.includes(c)) conceptOrder.push(c);
  };

  for (const d of rewards.days) if (inLastWeek(d, today)) activeDates.add(d);

  let drawingsCount = 0;
  for (const [d, count] of Object.entries(parentLog.drawings)) {
    if (inLastWeek(d, today)) {
      drawingsCount += count;
      activeDates.add(d);
    }
  }

  let questsSolved = 0;
  for (const [questId, rec] of Object.entries(path.quests)) {
    if (inLastWeek(rec.d, today)) {
      questsSolved += 1;
      activeDates.add(rec.d);
      const q = QUEST_BY_ID.get(questId);
      if (q) addConcept(q.concept);
    }
  }
  for (const [islandKey, d] of Object.entries(path.sailed)) {
    if (inLastWeek(d, today)) {
      activeDates.add(d);
      const island = islandOf(islandKey);
      if (island) addConcept(island.concept);
    }
  }

  let adventureWon = 0;
  for (const [key, rec] of Object.entries(adventure.levels)) {
    if (inLastWeek(rec.d, today)) {
      adventureWon += 1;
      activeDates.add(rec.d);
      const levelId = key.split(':')[1] ?? '';
      const level = LEVEL_BY_ID.get(levelId);
      if (level) addConcept(REALM_CONCEPT[level.realm]);
    }
  }

  let dailySolved = 0;
  if (isDateKey(today)) {
    const todayPuzzle = puzzleDayFromKey(today);
    const seenDaily = new Set<string>();
    for (const k of Object.keys(daily)) {
      const [numStr] = k.split(':');
      const num = Number(numStr);
      if (Number.isInteger(num) && num <= todayPuzzle && num >= todayPuzzle - 6 && !seenDaily.has(numStr!)) {
        seenDaily.add(numStr!);
        dailySolved += 1;
      }
    }
  }

  const weekDays: WeekDaySummary[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const drawings = parentLog.drawings[date] ?? 0;
    return { date, active: activeDates.has(date), drawings, isToday: date === today };
  });

  const conceptsThisWeek = conceptOrder.map((c) => conceptText(c, CONCEPTS[c], lang).name);
  const daysActive = weekDays.filter((d) => d.active).length;

  const trimmedName = name?.trim() ?? '';
  const who = trimmedName || t('parents.childFallback');
  const conceptsList = joinList(conceptsThisWeek.slice(0, 3), t('word.and'));
  const drawingsText = pluralIn(lang, 'parents.drawings', drawingsCount);

  let headline: string;
  if (daysActive === 0 && drawingsCount === 0 && questsSolved === 0 && adventureWon === 0 && dailySolved === 0) {
    headline = t('parents.headline.quiet');
  } else if (conceptsThisWeek.length > 0 && drawingsCount > 0) {
    headline = t('parents.headline.conceptsAndDrawings', { who, concepts: conceptsList, drawings: drawingsText });
  } else if (conceptsThisWeek.length > 0) {
    headline = t('parents.headline.conceptsOnly', { who, concepts: conceptsList });
  } else if (drawingsCount > 0) {
    headline = t('parents.headline.drawingsOnly', { who, drawings: drawingsText });
  } else {
    headline = t('parents.headline.activityOnly', { who, days: pluralIn(lang, 'parents.days', Math.max(1, daysActive)) });
  }

  const parts = [
    drawingsCount > 0 ? drawingsText : null,
    questsSolved > 0 ? pluralIn(lang, 'parents.quests', questsSolved) : null,
    adventureWon > 0 ? pluralIn(lang, 'parents.adventures', adventureWon) : null,
    daysActive > 0 ? pluralIn(lang, 'parents.days', daysActive) : null,
  ].filter((x): x is string => Boolean(x));

  const shareSummary = parts.length ? `${headline} (${parts.join(', ')})` : headline;

  return {
    daysActive,
    drawingsCount,
    questsSolved,
    adventureWon,
    dailySolved,
    conceptIds: conceptOrder,
    conceptsThisWeek,
    allTimeQuests: Object.keys(path.quests).length,
    allTimeAdventure: Object.keys(adventure.levels).length,
    totalDays: rewards.days.length,
    weekDays,
    headline,
    shareSummary,
  };
}

export interface TogetherIdea {
  id: string;
  title: string;
  body: string;
  code?: string;
  actionKind: 'studio' | 'adventure';
}

const CODE_SNIPPETS = {
  littleWalk: 'REPEAT 4 [FD 80 RT 90]',
  littleStar: 'SETPENCOLOR "orange\nREPEAT 5 [FD 100 RT 144]',
  coderLoops: 'REPEAT 8 [REPEAT 4 [FD 60 RT 90] RT 45]',
  coderPolygon: 'TO SHAPE :sides\n  REPEAT :sides [FD 70 RT 360 / :sides]\nEND\nSHAPE 6',
  coderColors: 'REPEAT 6 [SETPENCOLOR RANDOM 15 CIRCLE 60 RT 60]',
};

/** Pick three short offline-friendly activities parents and children can try together. */
export function suggestTogether(summary: WeeklySummary, mode: AgeMode, lang: Lang): TogetherIdea[] {
  const t = translator(lang);
  const loc = (src: string) => localizeSource(src, lang);

  if (mode === 'little') {
    const first: TogetherIdea = summary.conceptIds.includes('loops')
      ? { id: 'little-pattern', title: t('parents.idea.littleLoops.title'), body: t('parents.idea.littleLoops.body'), code: loc(CODE_SNIPPETS.littleStar), actionKind: 'studio' }
      : { id: 'little-walk', title: t('parents.idea.littleWalk.title'), body: t('parents.idea.littleWalk.body'), code: loc(CODE_SNIPPETS.littleWalk), actionKind: 'studio' };
    return [
      first,
      { id: 'little-turn', title: t('parents.idea.littleTalk.title'), body: t('parents.idea.littleTalk.body'), actionKind: 'studio' },
      { id: 'little-adv', title: t('parents.idea.adventure.title'), body: t('parents.idea.adventure.body'), actionKind: 'adventure' },
    ];
  }

  const first: TogetherIdea = summary.conceptIds.includes('functions')
    ? { id: 'coder-poly', title: t('parents.idea.coderShape.title'), body: t('parents.idea.coderShape.body'), code: loc(CODE_SNIPPETS.coderPolygon), actionKind: 'studio' }
    : { id: 'coder-loops', title: t('parents.idea.coderLoops.title'), body: t('parents.idea.coderLoops.body'), code: loc(CODE_SNIPPETS.coderLoops), actionKind: 'studio' };

  return [
    first,
    { id: 'coder-guess', title: t('parents.idea.coderPredict.title'), body: t('parents.idea.coderPredict.body'), code: loc(CODE_SNIPPETS.coderColors), actionKind: 'studio' },
    { id: 'coder-adv', title: t('parents.idea.adventure.title'), body: t('parents.idea.adventure.body'), actionKind: 'adventure' },
  ];
}
