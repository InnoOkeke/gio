import type { StoryBookId } from '../../logo/stories.js';

export const STORY_KEY = 'gio.stories';

export interface StoryStore {
  v: 1;
  solved: Record<string, { d: string }>;
}

const PREFIX_MAP: readonly { prefix: string; book: StoryBookId }[] = [
  { prefix: 'st-lagos-', book: 'lagos-market' },
  { prefix: 'st-match-', book: 'football-match' },
  { prefix: 'st-party-', book: 'birthday-party' },
  { prefix: 'st-light-', book: 'coast-lighthouse' },
];

export function bookIdFromStoryPageId(id: string): StoryBookId | null {
  for (const entry of PREFIX_MAP) {
    if (id.startsWith(entry.prefix)) return entry.book;
  }
  return null;
}

export function emptyStories(): StoryStore {
  return { v: 1, solved: {} };
}

export function parseStories(raw: string | null): StoryStore {
  if (!raw) return emptyStories();
  try {
    const o = JSON.parse(raw) as Partial<StoryStore>;
    if (o?.v !== 1 || !o.solved || typeof o.solved !== 'object') return emptyStories();
    const solved: Record<string, { d: string }> = {};
    for (const [k, v] of Object.entries(o.solved)) {
      if (k.startsWith('st-') && v && typeof v === 'object' && typeof v.d === 'string') {
        solved[k] = { d: v.d };
      }
    }
    return { v: 1, solved };
  } catch {
    return emptyStories();
  }
}

export function recordStoryPage(store: StoryStore, pageId: string, today: string): StoryStore {
  return {
    v: 1,
    solved: {
      ...store.solved,
      [pageId]: { d: today },
    },
  };
}

export function readStories(): StoryStore {
  try {
    return parseStories(window.localStorage.getItem(STORY_KEY));
  } catch {
    return emptyStories();
  }
}

export function saveStoryPage(pageId: string, today: string): StoryStore {
  const next = recordStoryPage(readStories(), pageId, today);
  try {
    window.localStorage.setItem(STORY_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable or full: return state silently.
  }
  return next;
}
