import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { check, execute, localizeSource, toBlocks } from '../src/logo/index.js';
import { checkQuest } from '../src/logo/quests.js';
import {
  activeSeason,
  orderedSeasons,
  SEASONAL_CHALLENGES,
  seasonalChallengesFor,
  SEASONS,
  toSeasonalQuest,
} from '../src/logo/seasonal.js';
import { localizeQuest } from '../src/i18n/content.js';
import {
  emptySeasonal,
  parseSeasonal,
  recordSeasonalSolve,
  seasonIdFromChallengeId,
  setWornOutfit,
} from '../src/ui/seasonal/state';
import { TurtleSprite } from '../src/ui/components/TurtleSprite';
import { OutfitProvider } from '../src/ui/gio/outfit';
import { LangProvider } from '../src/ui/lang';
import { ModeProvider } from '../src/ui/mode';
import Seasonal from '../src/ui/pages/Seasonal';

describe('Seasonal events curriculum', () => {
  it('defines 6 seasons and 18 challenges that parse, execute, pass checkQuest, and reject trivial code', () => {
    expect(SEASONS).toHaveLength(6);
    expect(SEASONAL_CHALLENGES).toHaveLength(18);
    const seen = new Set<string>();
    for (const c of SEASONAL_CHALLENGES) {
      expect(seen.has(c.id)).toBe(false);
      seen.add(c.id);
      const q = toSeasonalQuest(c, c.audience === 'both' ? 'little' : 'coder');
      const parsed = check(c.target);
      expect(parsed.ok, `${c.id} parses`).toBe(true);
      expect(execute(c.target).ok, `${c.id} executes`).toBe(true);
      expect(checkQuest(q, c.target).pass, `${c.id} passes target`).toBe(true);
      expect(checkQuest(q, 'FD 10').pass, `${c.id} rejects trivial FD 10`).toBe(false);
      if (c.audience === 'both' && parsed.ok) {
        expect(toBlocks(parsed.program).ok, `${c.id} converts to blocks`).toBe(true);
      }
      for (const lang of ['en', 'pcm', 'fr', 'es'] as const) {
        const localized = localizeQuest(q, lang);
        expect(localized.title.length, `${c.id} title in ${lang}`).toBeGreaterThan(0);
        expect(localized.goal.length, `${c.id} goal in ${lang}`).toBeGreaterThan(0);
        expect(localized.hint.length, `${c.id} hint in ${lang}`).toBeGreaterThan(0);
        if (c.id !== 's-spooky-ghost') {
          const translated = localizeSource(c.target, lang);
          expect(checkQuest(q, translated).pass, `${c.id} passes translated code in ${lang}`).toBe(true);
        }
      }
    }
  });

  it('filters challenges by age mode and orders active season first', () => {
    expect(seasonalChallengesFor('spooky', 'little')).toHaveLength(2);
    expect(seasonalChallengesFor('spooky', 'coder')).toHaveLength(3);
    expect(activeSeason(new Date('2026-10-31T12:00:00Z'))).toBe('spooky');
    expect(activeSeason(new Date('2026-12-25T12:00:00Z'))).toBe('festive');
    expect(activeSeason(new Date('2026-01-02T12:00:00Z'))).toBe('festive');
    expect(activeSeason(new Date('2026-04-10T12:00:00Z'))).toBe('eid');
    expect(activeSeason(new Date('2026-05-15T12:00:00Z'))).toBe('spring');
    expect(activeSeason(new Date('2026-07-04T12:00:00Z'))).toBe('independence');
    expect(activeSeason(new Date('2026-08-15T12:00:00Z'))).toBe('summer');
    expect(activeSeason(new Date('2026-10-01T12:00:00Z'))).toBe('independence');
    expect(activeSeason(new Date('2026-02-14T12:00:00Z'))).toBeNull();
    expect(orderedSeasons(new Date('2026-12-25T12:00:00Z'))[0]?.id).toBe('festive');
  });
});

describe('Seasonal store and UI', () => {
  it('parses tolerantly, unlocks and auto-equips on first solve, and guards locked outfits', () => {
    expect(parseSeasonal(null)).toEqual(emptySeasonal());
    expect(parseSeasonal('{bad')).toEqual(emptySeasonal());
    expect(seasonIdFromChallengeId('s-spooky-pumpkin')).toBe('spooky');
    expect(seasonIdFromChallengeId('s-ind-flag')).toBe('independence');
    expect(seasonIdFromChallengeId('s-spring-flower')).toBe('spring');
    expect(seasonIdFromChallengeId('s-summer-sun')).toBe('summer');
    expect(seasonIdFromChallengeId('other')).toBeNull();

    let s = emptySeasonal();
    // Locked outfit cannot be worn before unlocking.
    expect(setWornOutfit(s, 'festive').worn).toBeNull();

    const first = recordSeasonalSolve(s, 's-spooky-pumpkin', 'spooky', '2026-11-29');
    expect(first.newlyUnlocked).toBe(true);
    expect(first.store.unlocked).toEqual(['spooky']);
    expect(first.store.worn).toBe('spooky');

    const second = recordSeasonalSolve(first.store, 's-spooky-house', 'spooky', '2026-11-29');
    expect(second.newlyUnlocked).toBe(false);
    s = setWornOutfit(second.store, null);
    expect(s.worn).toBeNull();
    s = setWornOutfit(s, 'spooky');
    expect(s.worn).toBe('spooky');

    const reparsed = parseSeasonal(JSON.stringify(s));
    expect(reparsed).toEqual(s);
  });

  it('renders /seasonal and Gio outfit SVG layers in SSR markup', () => {
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(
          LangProvider,
          null,
          createElement(
            OutfitProvider,
            null,
            createElement(ModeProvider, null, createElement(Seasonal)),
          ),
        ),
      ),
    );
    expect(html).toContain('Seasonal stages');
    expect(html).toContain('Spooky Season');
    expect(html).toContain('Eid Lanterns');
    expect(html).toContain('Spring Blooms');
    expect(html).toContain('Sunny Summer');

    const turtle = renderToStaticMarkup(createElement(TurtleSprite, { mood: 'happy', outfit: 'spooky' }));
    expect(turtle).toContain('data-outfit="spooky"');
    const springTurtle = renderToStaticMarkup(createElement(TurtleSprite, { mood: 'happy', outfit: 'spring' }));
    expect(springTurtle).toContain('data-outfit="spring"');
    const summerTurtle = renderToStaticMarkup(createElement(TurtleSprite, { mood: 'happy', outfit: 'summer' }));
    expect(summerTurtle).toContain('data-outfit="summer"');
  });
});
