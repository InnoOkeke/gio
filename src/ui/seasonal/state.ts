import type { SeasonId } from '../../logo/seasonal.js';

export const SEASONAL_KEY = 'gio.seasonal';
export const SEASON_IDS: readonly SeasonId[] = ['spooky', 'festive', 'eid', 'independence', 'spring', 'summer'];

export interface SeasonalStore {
  v: 1;
  solved: Record<string, { d: string }>;
  unlocked: SeasonId[];
  worn: SeasonId | null;
}

const PREFIX_MAP: readonly { prefix: string; season: SeasonId }[] = [
  { prefix: 's-spooky-', season: 'spooky' },
  { prefix: 's-festive-', season: 'festive' },
  { prefix: 's-eid-', season: 'eid' },
  { prefix: 's-ind-', season: 'independence' },
  { prefix: 's-spring-', season: 'spring' },
  { prefix: 's-summer-', season: 'summer' },
];

export function isSeasonId(v: unknown): v is SeasonId {
  return typeof v === 'string' && (SEASON_IDS as readonly string[]).includes(v);
}

/** Map a seasonal challenge id (`s-*`) to its season without importing the full challenge catalog. */
export function seasonIdFromChallengeId(id: string): SeasonId | null {
  for (const entry of PREFIX_MAP) {
    if (id.startsWith(entry.prefix)) return entry.season;
  }
  return null;
}

export function emptySeasonal(): SeasonalStore {
  return { v: 1, solved: {}, unlocked: [], worn: null };
}

export function parseSeasonal(raw: string | null): SeasonalStore {
  if (!raw) return emptySeasonal();
  try {
    const o = JSON.parse(raw) as Partial<SeasonalStore>;
    if (o?.v !== 1) return emptySeasonal();
    const solved: Record<string, { d: string }> = {};
    if (o.solved && typeof o.solved === 'object') {
      for (const [k, v] of Object.entries(o.solved)) {
        if (k.startsWith('s-') && v && typeof v === 'object' && typeof v.d === 'string') {
          solved[k] = { d: v.d };
        }
      }
    }
    const unlocked: SeasonId[] = [];
    if (Array.isArray(o.unlocked)) {
      for (const id of o.unlocked) {
        if (isSeasonId(id) && !unlocked.includes(id)) unlocked.push(id);
      }
    }
    // Ensure any solved challenge guarantees its season's outfit is unlocked.
    for (const id of Object.keys(solved)) {
      const s = seasonIdFromChallengeId(id);
      if (s && !unlocked.includes(s)) unlocked.push(s);
    }
    const worn = isSeasonId(o.worn) && unlocked.includes(o.worn) ? o.worn : null;
    return { v: 1, solved, unlocked, worn };
  } catch {
    return emptySeasonal();
  }
}

export function recordSeasonalSolve(
  store: SeasonalStore,
  challengeId: string,
  season: SeasonId,
  today: string,
): { store: SeasonalStore; newlyUnlocked: boolean } {
  const solved = { ...store.solved, [challengeId]: { d: today } };
  const newlyUnlocked = !store.unlocked.includes(season);
  const unlocked = newlyUnlocked ? [...store.unlocked, season] : store.unlocked;
  const worn = newlyUnlocked ? season : store.worn;
  return { store: { v: 1, solved, unlocked, worn }, newlyUnlocked };
}

export function setWornOutfit(store: SeasonalStore, outfit: SeasonId | null): SeasonalStore {
  if (outfit === null) return { ...store, worn: null };
  if (!store.unlocked.includes(outfit)) return store;
  return { ...store, worn: outfit };
}

export function readSeasonal(): SeasonalStore {
  try {
    return parseSeasonal(window.localStorage.getItem(SEASONAL_KEY));
  } catch {
    return emptySeasonal();
  }
}

export function writeSeasonal(store: SeasonalStore): void {
  try {
    window.localStorage.setItem(SEASONAL_KEY, JSON.stringify(store));
  } catch {
    // Storage full or unavailable: silent like rewards and mathland.
  }
}
