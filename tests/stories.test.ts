import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { check, execute, localizeSource, toBlocks } from '../src/logo/index.js';
import { checkQuest } from '../src/logo/quests.js';
import {
  nextStoryPage,
  STORY_BOOKS,
  STORY_PAGES,
  storyBookById,
  storyPageById,
  storyPagesFor,
  toStoryQuest,
} from '../src/logo/stories.js';
import {
  bookIdFromStoryPageId,
  emptyStories,
  parseStories,
  recordStoryPage,
} from '../src/ui/stories/state';
import { OutfitProvider } from '../src/ui/gio/outfit';
import { LangProvider } from '../src/ui/lang';
import { ModeProvider } from '../src/ui/mode';
import Stories from '../src/ui/pages/Stories';

describe('Story adventures curriculum', () => {
  it('defines 4 books and 12 pages that parse, run, pass checkQuest, and reject trivial code', () => {
    expect(STORY_BOOKS).toHaveLength(4);
    expect(STORY_PAGES).toHaveLength(12);
    const ids = new Set<string>();
    for (const p of STORY_PAGES) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      const q = toStoryQuest(p, p.audience === 'both' ? 'little' : 'coder');
      const parsed = check(p.target);
      expect(parsed.ok, `${p.id} parses`).toBe(true);
      expect(execute(p.target).ok, `${p.id} executes`).toBe(true);
      expect(checkQuest(q, p.target).pass, `${p.id} passes target`).toBe(true);
      expect(checkQuest(q, 'FD 10').pass, `${p.id} rejects trivial FD 10`).toBe(false);
      if (p.audience === 'both' && parsed.ok) {
        expect(toBlocks(parsed.program).ok, `${p.id} converts to blocks`).toBe(true);
      }
      for (const lang of ['en', 'pcm', 'fr', 'es'] as const) {
        const lq = toStoryQuest(p, q.audience, lang);
        expect(lq.title.length, `${p.id} title in ${lang}`).toBeGreaterThan(0);
        expect(p.text[lang].narrative.length, `${p.id} narrative in ${lang}`).toBeGreaterThan(0);
        expect(lq.goal.length, `${p.id} goal in ${lang}`).toBeGreaterThan(0);
        expect(lq.hint.length, `${p.id} hint in ${lang}`).toBeGreaterThan(0);
        if (p.id !== 'st-light-beam') {
          const translated = localizeSource(p.target, lang);
          expect(checkQuest(q, translated).pass, `${p.id} passes translated code in ${lang}`).toBe(true);
        }
      }
    }
  });

  it('filters pages by age mode and advances cleanly between pages', () => {
    const lagos = storyBookById('lagos-market')!;
    expect(storyPagesFor(lagos, 'little')).toHaveLength(2);
    expect(storyPagesFor(lagos, 'coder')).toHaveLength(3);
    expect(nextStoryPage('st-lagos-bridge', 'little')).toEqual({ bookId: 'lagos-market', pageIndex: 1 });
    expect(storyPageById('st-light-beam')?.concept).toBe('decisions');
  });
});

describe('Story storage and /stories SSR render', () => {
  it('parses tolerantly, records solved pages, and maps page IDs to book IDs', () => {
    expect(parseStories(null)).toEqual(emptyStories());
    expect(parseStories('{invalid')).toEqual(emptyStories());
    expect(bookIdFromStoryPageId('st-lagos-bridge')).toBe('lagos-market');
    expect(bookIdFromStoryPageId('st-match-circle')).toBe('football-match');
    expect(bookIdFromStoryPageId('st-party-cake')).toBe('birthday-party');
    expect(bookIdFromStoryPageId('st-light-beam')).toBe('coast-lighthouse');
    expect(bookIdFromStoryPageId('other')).toBeNull();

    const s = recordStoryPage(emptyStories(), 'st-lagos-bridge', '2026-11-29');
    expect(s.solved['st-lagos-bridge']?.d).toBe('2026-11-29');
    expect(parseStories(JSON.stringify(s))).toEqual(s);
  });

  it('renders all 4 books and the active story chapter in SSR markup', () => {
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
            createElement(ModeProvider, null, createElement(Stories)),
          ),
        ),
      ),
    );
    expect(html).toContain('Market Day in Lagos');
    expect(html).toContain('The Big Football Match');
    expect(html).toContain('Birthday Party');
    expect(html).toContain('The Coastal Lighthouse');
    expect(html).toContain('Auntie Titi');
  });
});
