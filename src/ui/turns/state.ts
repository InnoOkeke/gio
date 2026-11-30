import type { Lang } from '../../i18n/index.js';
import { check, localizeSource } from '../../logo/index.js';

export interface TurnMove {
  player: 1 | 2;
  code: string;
}

export interface TurnsSession {
  turn: 1 | 2;
  players: [string, string];
  moves: TurnMove[];
}

export function createTurns(p1: string, p2: string): TurnsSession {
  return {
    turn: 1,
    players: [p1, p2],
    moves: [],
  };
}

export type TurnValidation =
  | { ok: true; code: string }
  | { ok: false; reason: 'empty' | 'multi' | 'invalid'; message?: string };

/** Confirm a turn holds exactly one valid Logo command (a simple command or single REPEAT loop). */
export function validateOneTurn(raw: string): TurnValidation {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, reason: 'empty' };
  const parsed = check(trimmed);
  if (!parsed.ok) return { ok: false, reason: 'invalid', message: parsed.problem.message };
  if (parsed.program.procedures.size > 0 || parsed.program.main.length !== 1) {
    return { ok: false, reason: 'multi' };
  }
  return { ok: true, code: trimmed };
}

export function applyTurn(session: TurnsSession, code: string): TurnsSession {
  const trimmed = code.trim();
  if (!trimmed) return session;
  return {
    ...session,
    turn: session.turn === 1 ? 2 : 1,
    moves: [...session.moves, { player: session.turn, code: trimmed }],
  };
}

export function undoTurn(session: TurnsSession): TurnsSession {
  if (session.moves.length === 0) return session;
  const last = session.moves[session.moves.length - 1]!;
  return {
    ...session,
    turn: last.player,
    moves: session.moves.slice(0, -1),
  };
}

export function turnsProgram(session: TurnsSession, lang: Lang): string {
  const joined = session.moves.map((m) => m.code).join('\n');
  return lang === 'en' ? joined : localizeSource(joined, lang);
}

const LITTLE_SNIPPETS = [
  'FD 60',
  'RT 90',
  'LT 90',
  'RT 45',
  'CIRCLE 40',
  'SETPENCOLOR "red',
  'SETPENCOLOR "blue',
  'SETPENCOLOR "purple',
];

const CODER_SNIPPETS = [
  ...LITTLE_SNIPPETS,
  'REPEAT 4 [FD 50 RT 90]',
];

export function quickTurnSnippets(lang: Lang, little: boolean): string[] {
  const list = little ? LITTLE_SNIPPETS : CODER_SNIPPETS;
  return lang === 'en' ? [...list] : list.map((s) => localizeSource(s, lang));
}
