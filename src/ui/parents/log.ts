/**
 * The drawing log behind the parents' weekly card (`gio.parents`). Kept apart from weekly.ts so the studio can
 * count a drawing without loading the quest and adventure data the weekly summary needs.
 */
import { isDateKey, localDateKey } from '../gio/rewards';

export const PARENTS_KEY = 'gio.parents';
/** Calendar days kept in `gio.parents` (five weeks). Older days are pruned. */
const KEEP_DAYS = 35;
const MAX_DRAWINGS_PER_DAY = 9999;

export interface ParentLog {
  v: 1;
  /** Local date (YYYY-MM-DD) to finished drawings run by the child that day. */
  drawings: Record<string, number>;
}

export function emptyParentLog(): ParentLog {
  return { v: 1, drawings: {} };
}

function pruneLog(drawings: Record<string, number>): ParentLog {
  const keys = Object.keys(drawings).sort().slice(-KEEP_DAYS);
  const kept: Record<string, number> = {};
  for (const k of keys) kept[k] = drawings[k]!;
  return { v: 1, drawings: kept };
}

/** Read whatever came out of `gio.parents`. Bad dates or counts are dropped; never throws. */
export function parseParentLog(raw: unknown): ParentLog {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return emptyParentLog();
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1 || typeof obj.drawings !== 'object' || obj.drawings === null || Array.isArray(obj.drawings)) {
    return emptyParentLog();
  }
  const clean: Record<string, number> = {};
  for (const [date, count] of Object.entries(obj.drawings as Record<string, unknown>)) {
    if (!isDateKey(date) || typeof count !== 'number' || !Number.isInteger(count) || count < 1) continue;
    clean[date] = Math.min(count, MAX_DRAWINGS_PER_DAY);
  }
  return pruneLog(clean);
}

/** Pure helper: count one drawing on `today` (YYYY-MM-DD). */
export function addDrawing(log: ParentLog, today: string): ParentLog {
  if (!isDateKey(today)) return log;
  const prev = log.drawings[today] ?? 0;
  return pruneLog({ ...log.drawings, [today]: Math.min(prev + 1, MAX_DRAWINGS_PER_DAY) });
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

export function readParentLog(store: ReadStore | null = defaultStore()): ParentLog {
  if (!store) return emptyParentLog();
  try {
    const raw = store.getItem(PARENTS_KEY);
    return raw === null ? emptyParentLog() : parseParentLog(JSON.parse(raw) as unknown);
  } catch {
    return emptyParentLog();
  }
}

export function recordDrawing(today = localDateKey(new Date()), store: WriteStore | null = defaultStore()): ParentLog {
  const next = addDrawing(readParentLog(store), today);
  if (store) {
    try {
      store.setItem(PARENTS_KEY, JSON.stringify(next));
    } catch {
      /* private browsing: kept only in memory */
    }
  }
  return next;
}
