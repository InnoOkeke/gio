import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { check, execute, localizeSource, toBlocks } from '../src/logo/index.js';
import { checkQuest } from '../src/logo/quests.js';
import { MATH_CHALLENGES, MATH_UNITS, mathChallengeById, mathChallengesFor, toStudioQuest } from '../src/logo/mathland.js';
import { emptyMathland, MATHLAND_KEY, parseMathland, readMathland, recordMathChallenge, saveMathChallenge, unitProgress } from '../src/ui/mathland/state';
import { LangProvider } from '../src/ui/lang';
import { ModeProvider } from '../src/ui/mode';
import Mathland from '../src/ui/pages/Mathland';

function memoryStore(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('Mathland challenges', () => {
  it('defines 6 units and 18 challenges that parse, run, pass checkQuest, and reject trivial code', () => {
    expect(MATH_UNITS).toHaveLength(6);
    expect(MATH_CHALLENGES).toHaveLength(18);
    const ids = new Set<string>();
    for (const c of MATH_CHALLENGES) {
      expect(ids.has(c.id)).toBe(false);
      ids.add(c.id);
      const parsed = check(c.solution);
      expect(parsed.ok, `${c.id} parses`).toBe(true);
      expect(execute(c.solution).ok, `${c.id} executes`).toBe(true);
      expect(checkQuest(c, c.solution).pass, `${c.id} passes solution`).toBe(true);
      expect(checkQuest(c, 'FD 10').pass, `${c.id} rejects trivial FD 10`).toBe(false);
      if (c.mathAudience === 'both' && parsed.ok) {
        expect(toBlocks(parsed.program).ok, `${c.id} converts to blocks`).toBe(true);
      }
      for (const lang of ['pcm', 'fr', 'es'] as const) {
        const localized = localizeSource(c.solution, lang);
        expect(checkQuest(c, localized).pass, `${c.id} passes in ${lang}`).toBe(true);
      }
    }
  });

  it('filters challenges cleanly by age mode', () => {
    const coords = MATH_UNITS.find((u) => u.id === 'coordinates')!;
    expect(mathChallengesFor(coords, 'little')).toHaveLength(0);
    expect(mathChallengesFor(coords, 'coder')).toHaveLength(3);
    const q = toStudioQuest(mathChallengeById('m-angle-tri')!, 'coder');
    expect(q.audience).toBe('coder');
  });
});

describe('Mathland storage and page render', () => {
  it('parses tolerantly, records shortest solves, and computes unit progress', () => {
    expect(parseMathland(null)).toEqual(emptyMathland());
    expect(parseMathland('bad')).toEqual(emptyMathland());
    const store = memoryStore();
    expect(saveMathChallenge('m-angle-tri', 'FD 110 RT 120 FD 110 RT 120 FD 110 RT 120', '2026-11-29', store)).toBe(true);
    expect(readMathland(store).solved['m-angle-tri']?.commands).toBe(6);
    expect(saveMathChallenge('m-angle-tri', 'REPEAT 3 [FD 110 RT 120]', '2026-11-29', store)).toBe(true);
    expect(readMathland(store).solved['m-angle-tri']?.commands).toBe(3);
    expect(JSON.parse(store.getItem(MATHLAND_KEY) ?? '{}')).toEqual(readMathland(store));

    const angles = MATH_UNITS.find((u) => u.id === 'angles')!;
    expect(unitProgress(angles, 'little', readMathland(store))).toEqual({ done: 1, total: 2 });
    const next = recordMathChallenge(emptyMathland(), 'unknown-id', 'FD 10', '2026-11-29');
    expect(next.saved).toBe(false);
  });

  it('renders /mathland cleanly in SSR', () => {
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        { initialEntries: ['/mathland'] },
        createElement(LangProvider, null, createElement(ModeProvider, null, createElement(Mathland))),
      ),
    );
    expect(html).toContain('Mathland');
    expect(html).toContain('Angles &amp; full turns');
    expect(html).toContain('/parents');
  });
});
