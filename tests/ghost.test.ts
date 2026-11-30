import { describe, expect, it } from 'vitest';
import { emptyGhosts, getGhost, GHOST_KEY, parseGhosts, readGhosts, recordGhost, saveGhost } from '../src/ui/ghost';

function memoryStore(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('ghost race local store', () => {
  it('parses tolerantly and drops malformed entries', () => {
    expect(parseGhosts(null)).toEqual(emptyGhosts());
    expect(parseGhosts('oops')).toEqual(emptyGhosts());
    const parsed = parseGhosts({
      v: 1,
      runs: {
        'c-square': { code: 'REPEAT 4 [FD 100 RT 90]', commands: 3, d: '2026-11-28' },
        badDate: { code: 'FD 10', commands: 1, d: 'nope' },
        badCount: { code: 'FD 10', commands: 0, d: '2026-11-28' },
      },
    });
    expect(Object.keys(parsed.runs)).toEqual(['c-square']);
  });

  it('stores the first solve, replaces only strictly shorter runs, and reports beat', () => {
    const first = recordGhost(emptyGhosts(), 'c-square', 'FD 100 RT 90 FD 100 RT 90 FD 100 RT 90 FD 100 RT 90', '2026-11-27');
    expect(first.saved).toBe(true);
    expect(first.beat).toBe(false);
    expect(first.commands).toBe(8);

    const slower = recordGhost(first.store, 'c-square', 'SETPENCOLOR "red FD 100 RT 90 FD 100 RT 90 FD 100 RT 90 FD 100 RT 90', '2026-11-28');
    expect(slower.saved).toBe(false);
    expect(slower.beat).toBe(false);
    expect(slower.store.runs['c-square']!.commands).toBe(8);

    const faster = recordGhost(first.store, 'c-square', 'REPEAT 4 [FD 100 RT 90]', '2026-11-28');
    expect(faster.saved).toBe(true);
    expect(faster.beat).toBe(true);
    expect(faster.prevCommands).toBe(8);
    expect(faster.commands).toBe(3);
  });

  it('persists cleanly via saveGhost / getGhost', () => {
    const store = memoryStore();
    saveGhost('l-square', 'REPEAT 4 [FD 80 RT 90]', '2026-11-28', store);
    expect(getGhost('l-square', store)?.commands).toBe(3);
    expect(readGhosts(store)).toEqual(JSON.parse(store.getItem(GHOST_KEY) ?? '{}'));
  });
});
