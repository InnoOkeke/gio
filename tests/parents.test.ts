import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LangProvider } from '../src/ui/lang';
import { ModeProvider } from '../src/ui/mode';
import Parents from '../src/ui/pages/Parents';
import {
  addDrawing,
  buildWeeklySummary,
  emptyParentLog,
  parseParentLog,
  PARENTS_KEY,
  readParentLog,
  recordDrawing,
  suggestTogether,
} from '../src/ui/parents/weekly';
import { emptyAdventure } from '../src/ui/adventure/state';
import { emptyRewards } from '../src/ui/gio/rewards';
import { emptyPath } from '../src/ui/path/state';

function memoryStore(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('parent drawing log', () => {
  it('parses tolerantly, drops bad entries and prunes older than 35 days', () => {
    expect(parseParentLog(null)).toEqual(emptyParentLog());
    expect(parseParentLog('nope')).toEqual(emptyParentLog());
    const many: Record<string, unknown> = { 'not-a-date': 3, '2026-01-01': 0, '2026-01-02': -1 };
    for (let d = 1; d <= 40; d++) {
      const m = d <= 31 ? `01-${String(d).padStart(2, '0')}` : `02-${String(d - 31).padStart(2, '0')}`;
      many[`2026-${m}`] = d;
    }
    const parsed = parseParentLog({ v: 1, drawings: many });
    expect(Object.keys(parsed.drawings)).toHaveLength(35);
    expect(parsed.drawings['2026-01-01']).toBeUndefined();
    expect(parsed.drawings['2026-02-09']).toBe(40);
  });

  it('increments drawings per day in store', () => {
    const store = memoryStore();
    recordDrawing('2026-11-28', store);
    recordDrawing('2026-11-28', store);
    recordDrawing('2026-11-27', store);
    const log = readParentLog(store);
    expect(log.drawings['2026-11-28']).toBe(2);
    expect(log.drawings['2026-11-27']).toBe(1);
    expect(JSON.parse(store.getItem(PARENTS_KEY) ?? '{}')).toEqual(log);
    expect(addDrawing(emptyParentLog(), 'bad-date')).toEqual(emptyParentLog());
  });
});

describe('buildWeeklySummary', () => {
  it('counts only the last 7 days and summarizes concepts and drawings with name', () => {
    const path = {
      ...emptyPath(),
      quests: {
        'c-repeat': { s: 'clean' as const, d: '2026-11-28' },
        'c-square': { s: 'clean' as const, d: '2026-11-22' },
        'c-line': { s: 'clean' as const, d: '2026-11-20' }, // 8 days ago -> outside 7-day window
      },
    };
    const adventure = {
      ...emptyAdventure(),
      levels: {
        'coder:woods-01': { stars: 3 as const, best: 2, d: '2026-11-26' },
      },
    };
    const rewards = {
      ...emptyRewards(),
      days: ['2026-11-20', '2026-11-22', '2026-11-26', '2026-11-28'],
    };
    const parentLog = parseParentLog({
      v: 1,
      drawings: { '2026-11-20': 5, '2026-11-25': 7, '2026-11-28': 5 },
    });

    const s = buildWeeklySummary({
      rewards,
      path,
      adventure,
      daily: {},
      parentLog,
      today: '2026-11-28',
      mode: 'coder',
      lang: 'en',
      name: 'Ada',
    });

    expect(s.drawingsCount).toBe(12);
    expect(s.questsSolved).toBe(2);
    expect(s.adventureWon).toBe(1);
    expect(s.daysActive).toBe(4);
    expect(s.conceptsThisWeek).toEqual(['Loops', 'First steps']);
    expect(s.headline).toBe('This week Ada explored Loops and First steps and drew 12 pictures.');
    expect(s.weekDays).toHaveLength(7);
    expect(s.weekDays[6]).toMatchObject({ date: '2026-11-28', active: true, isToday: true });
    expect(s.allTimeQuests).toBe(3);
  });

  it('gives calm localized headlines for quiet weeks across all four languages', () => {
    for (const lang of ['en', 'pcm', 'fr', 'es'] as const) {
      const s = buildWeeklySummary({
        rewards: emptyRewards(),
        path: emptyPath(),
        adventure: emptyAdventure(),
        daily: {},
        parentLog: emptyParentLog(),
        today: '2026-11-28',
        mode: 'little',
        lang,
      });
      expect(s.daysActive).toBe(0);
      expect(s.headline.length).toBeGreaterThan(10);
      expect(s.shareSummary).toBe(s.headline);
    }
  });
});

describe('suggestTogether & Parents page render', () => {
  it('returns age-specific suggestions with localized Logo examples', () => {
    const base = buildWeeklySummary({
      rewards: emptyRewards(),
      path: emptyPath(),
      adventure: emptyAdventure(),
      daily: {},
      parentLog: emptyParentLog(),
      today: '2026-11-28',
      mode: 'coder',
      lang: 'fr',
    });
    const coderFr = suggestTogether(base, 'coder', 'fr');
    expect(coderFr).toHaveLength(3);
    expect(coderFr[0]!.code).toContain('REPETE');

    const littleEs = suggestTogether(base, 'little', 'es');
    expect(littleEs).toHaveLength(3);
    expect(littleEs[0]!.code).toContain('REPITE');
  });

  it('renders the Parents page cleanly with no network or browser globals', () => {
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        { initialEntries: ['/parents'] },
        createElement(LangProvider, null, createElement(ModeProvider, null, createElement(Parents))),
      ),
    );
    expect(html).toContain('Parents learn along');
    expect(html).toContain('/privacy');
  });
});
