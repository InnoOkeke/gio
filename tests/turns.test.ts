import { describe, expect, it } from 'vitest';
import { applyTurn, createTurns, quickTurnSnippets, turnsProgram, undoTurn, validateOneTurn } from '../src/ui/turns/state';

describe('take-turns drawing', () => {
  it('validates single-command turns in any supported language', () => {
    expect(validateOneTurn('   ')).toEqual({ ok: false, reason: 'empty' });
    expect(validateOneTurn('FD 100 RT 90')).toEqual({ ok: false, reason: 'multi' });
    expect(validateOneTurn('TO BOX FD 10 END')).toEqual({ ok: false, reason: 'multi' });
    expect(validateOneTurn('NOTACOMMAND 5')).toMatchObject({ ok: false, reason: 'invalid' });
    expect(validateOneTurn('FD 80')).toEqual({ ok: true, code: 'FD 80' });
    expect(validateOneTurn('REPEAT 4 [FD 50 RT 90]')).toEqual({ ok: true, code: 'REPEAT 4 [FD 50 RT 90]' });
    expect(validateOneTurn('AVANCE 60')).toEqual({ ok: true, code: 'AVANCE 60' });
  });

  it('alternates turns cleanly and supports undo', () => {
    let s = createTurns('Ada', 'Sam');
    expect(s.turn).toBe(1);
    s = applyTurn(s, 'FD 60');
    expect(s.turn).toBe(2);
    expect(s.moves).toEqual([{ player: 1, code: 'FD 60' }]);
    s = applyTurn(s, 'RT 90');
    expect(s.turn).toBe(1);
    expect(turnsProgram(s, 'en')).toBe('FD 60\nRT 90');
    expect(turnsProgram(s, 'fr')).toBe('AV 60\nTD 90');

    s = undoTurn(s);
    expect(s.turn).toBe(2);
    expect(s.moves).toHaveLength(1);
    s = undoTurn(undoTurn(s));
    expect(s.turn).toBe(1);
    expect(s.moves).toEqual([]);
  });

  it('provides localized quick-move chips per age mode', () => {
    expect(quickTurnSnippets('en', true).every((c) => validateOneTurn(c).ok)).toBe(true);
    expect(quickTurnSnippets('fr', false).every((c) => validateOneTurn(c).ok)).toBe(true);
    expect(quickTurnSnippets('es', false).some((c) => c.startsWith('REPITE'))).toBe(true);
  });
});
