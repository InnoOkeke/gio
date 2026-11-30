import { commandsUsed } from '../logo/daily.js';
import { isDateKey, localDateKey } from './gio/rewards';

export const GHOST_KEY = 'gio.ghosts';
const MAX_GHOSTS = 80;
const MAX_CODE_CHARS = 4000;
const MAX_COMMANDS = 999;

export interface GhostRun {
  code: string;
  commands: number;
  /** Local date (YYYY-MM-DD) this best run was recorded. */
  d: string;
}

export interface GhostStore {
  v: 1;
  runs: Record<string, GhostRun>;
}

export function emptyGhosts(): GhostStore {
  return { v: 1, runs: {} };
}

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/** Read whatever came out of `gio.ghosts`. Bad entries are dropped; never throws. */
export function parseGhosts(raw: unknown): GhostStore {
  if (!isObject(raw) || raw.v !== 1 || !isObject(raw.runs)) return emptyGhosts();
  const entries = Object.entries(raw.runs).slice(0, MAX_GHOSTS);
  const runs: Record<string, GhostRun> = {};
  for (const [questId, value] of entries) {
    if (!questId || questId.length > 48 || !isObject(value)) continue;
    const { code, commands, d } = value;
    if (typeof code !== 'string' || !code.trim() || code.length > MAX_CODE_CHARS) continue;
    if (typeof commands !== 'number' || !Number.isInteger(commands) || commands < 1 || commands > MAX_COMMANDS) continue;
    if (typeof d !== 'string' || !isDateKey(d)) continue;
    runs[questId] = { code, commands, d };
  }
  return { v: 1, runs };
}

export interface RecordGhostResult {
  store: GhostStore;
  saved: boolean;
  beat: boolean;
  prevCommands: number | null;
  commands: number;
}

/**
 * Keep the shortest solved program for a quest. First solve stores the ghost quietly (`beat: false`).
 * Solving later in strictly fewer commands replaces the ghost and sets `beat: true`.
 */
export function recordGhost(store: GhostStore, questId: string, code: string, today: string): RecordGhostResult {
  const trimmed = code.trim();
  const parsedCommands = commandsUsed(trimmed);
  const commands = Math.max(1, Math.min(MAX_COMMANDS, parsedCommands ?? 1));
  if (!questId || !trimmed || trimmed.length > MAX_CODE_CHARS || !isDateKey(today)) {
    return { store, saved: false, beat: false, prevCommands: store.runs[questId]?.commands ?? null, commands };
  }
  const prev = store.runs[questId];
  if (prev && commands >= prev.commands) {
    return { store, saved: false, beat: false, prevCommands: prev.commands, commands };
  }
  const nextRuns: Record<string, GhostRun> = { ...store.runs, [questId]: { code: trimmed, commands, d: today } };
  const keys = Object.keys(nextRuns);
  if (keys.length > MAX_GHOSTS) {
    const oldest = keys
      .filter((k) => k !== questId)
      .sort((a, b) => nextRuns[a]!.d.localeCompare(nextRuns[b]!.d));
    for (const k of oldest.slice(0, keys.length - MAX_GHOSTS)) delete nextRuns[k];
  }
  return {
    store: { v: 1, runs: nextRuns },
    saved: true,
    beat: prev !== undefined && commands < prev.commands,
    prevCommands: prev?.commands ?? null,
    commands,
  };
}

type ReadStore = Pick<Storage, 'getItem'>;
type WriteStore = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStore(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function readGhosts(store: ReadStore | null = defaultStore()): GhostStore {
  if (!store) return emptyGhosts();
  try {
    const raw = store.getItem(GHOST_KEY);
    return raw === null ? emptyGhosts() : parseGhosts(JSON.parse(raw) as unknown);
  } catch {
    return emptyGhosts();
  }
}

export function getGhost(questId: string, store: ReadStore | null = defaultStore()): GhostRun | null {
  return readGhosts(store).runs[questId] ?? null;
}

export function saveGhost(
  questId: string,
  code: string,
  today = localDateKey(new Date()),
  store: WriteStore | null = defaultStore(),
): RecordGhostResult {
  const result = recordGhost(readGhosts(store), questId, code, today);
  if (result.saved && store) {
    try {
      store.setItem(GHOST_KEY, JSON.stringify(result.store));
    } catch {
      /* Private browsing: kept only in memory */
    }
  }
  return result;
}
