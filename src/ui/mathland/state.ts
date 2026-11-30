import { commandsUsed } from '../../logo/daily.js';
import { MATH_CHALLENGES, mathChallengeById, mathChallengesFor, type MathUnit } from '../../logo/mathland.js';
import { isDateKey, localDateKey } from '../gio/rewards';

export const MATHLAND_KEY = 'gio.mathland';
const VALID_IDS = new Set(MATH_CHALLENGES.map((c) => c.id));
const MAX_COMMANDS = 999;

export interface MathSolve {
  d: string;
  commands: number;
}

export interface MathlandStore {
  v: 1;
  solved: Record<string, MathSolve>;
}

export function emptyMathland(): MathlandStore {
  return { v: 1, solved: {} };
}

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/** Read whatever came out of `gio.mathland`. Drops invalid ids, bad dates, and bad counts. */
export function parseMathland(raw: unknown): MathlandStore {
  if (!isObject(raw) || raw.v !== 1 || !isObject(raw.solved)) return emptyMathland();
  const solved: Record<string, MathSolve> = {};
  for (const [id, rec] of Object.entries(raw.solved)) {
    if (!VALID_IDS.has(id) || !isObject(rec)) continue;
    const { d, commands } = rec;
    if (typeof d !== 'string' || !isDateKey(d)) continue;
    if (typeof commands !== 'number' || !Number.isInteger(commands) || commands < 1 || commands > MAX_COMMANDS) continue;
    solved[id] = { d, commands };
  }
  return { v: 1, solved };
}

/** Record a solved Mathland challenge, keeping the lowest command count. */
export function recordMathChallenge(
  store: MathlandStore,
  id: string,
  code: string,
  today: string,
): { store: MathlandStore; saved: boolean } {
  if (!mathChallengeById(id) || !isDateKey(today)) return { store, saved: false };
  const used = Math.max(1, Math.min(MAX_COMMANDS, commandsUsed(code.trim()) ?? 1));
  const prev = store.solved[id];
  if (prev && prev.commands <= used) return { store, saved: false };
  return {
    store: {
      v: 1,
      solved: {
        ...store.solved,
        [id]: { d: prev?.d ?? today, commands: used },
      },
    },
    saved: true,
  };
}

export function unitProgress(
  unit: MathUnit,
  mode: 'little' | 'coder',
  store: MathlandStore,
): { done: number; total: number } {
  const list = mathChallengesFor(unit, mode);
  const done = list.filter((c) => store.solved[c.id] !== undefined).length;
  return { done, total: list.length };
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

export function readMathland(store: ReadStore | null = defaultStore()): MathlandStore {
  if (!store) return emptyMathland();
  try {
    const raw = store.getItem(MATHLAND_KEY);
    return raw === null ? emptyMathland() : parseMathland(JSON.parse(raw) as unknown);
  } catch {
    return emptyMathland();
  }
}

export function saveMathChallenge(
  id: string,
  code: string,
  today = localDateKey(new Date()),
  store: WriteStore | null = defaultStore(),
): boolean {
  const res = recordMathChallenge(readMathland(store), id, code, today);
  if (res.saved && store) {
    try {
      store.setItem(MATHLAND_KEY, JSON.stringify(res.store));
    } catch {
      /* private browsing */
    }
  }
  return res.saved;
}
