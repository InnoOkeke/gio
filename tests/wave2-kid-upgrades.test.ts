import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { execute } from '../src/logo/index.js';
import PuzzleMakerDialog from '../src/ui/components/PuzzleMakerDialog';
import SongsDialog from '../src/ui/components/SongsDialog';
import StageDecorSheet from '../src/ui/components/StageDecorSheet';
import { LangProvider } from '../src/ui/lang';
import { decodeFriendPuzzle, encodeFriendPuzzle } from '../src/ui/puzzle/share';
import { INSTRUMENTS } from '../src/ui/runtime/sound';
import { BACKDROPS, nearestSegmentLine, STAMPS } from '../src/ui/stage/decor';

describe('Wave 2: Tap-to-trace, Friend Puzzles, Decor, and Instruments', () => {
  it('finds the exact Logo source line nearest to a stage click', () => {
    const code = 'FD 100\nRT 90\nFD 80';
    const res = execute(code);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // Line 1 draws (0, 0) -> (0, 100); Line 3 draws (0, 100) -> (80, 100)
    expect(nearestSegmentLine(res.result.events, 4, 50)).toBe(1);
    expect(nearestSegmentLine(res.result.events, 45, 96)).toBe(3);
    expect(nearestSegmentLine(res.result.events, -140, -140)).toBeNull();
  });

  it('encodes and validates shareable Friend Puzzles safely', () => {
    const token = encodeFriendPuzzle({ title: 'Étoile brillante', hint: 'REPEAT 5!', target: 'REPEAT 5 [FD 90 RT 144]' });
    const decoded = decodeFriendPuzzle(token);
    expect(decoded).toEqual({
      title: 'Étoile brillante',
      hint: 'REPEAT 5!',
      target: 'REPEAT 5 [FD 90 RT 144]',
    });

    const invalidTargetToken = encodeFriendPuzzle({ title: 'Bad', hint: 'nope', target: 'NOTACOMMAND 99' });
    expect(decodeFriendPuzzle(invalidTargetToken)).toBeNull();
    expect(decodeFriendPuzzle('%%%invalid%%%')).toBeNull();
  });

  it('exposes backdrops, stamps, instruments, and renders StageDecorSheet, PuzzleMakerDialog, and SongsDialog SSR', () => {
    expect(BACKDROPS).toEqual(['plain', 'grid', 'night', 'ocean', 'market']);
    expect(STAMPS).toHaveLength(8);
    expect(INSTRUMENTS).toEqual(['piano', 'marimba', 'synth', 'drums']);

    const wrap = (node: ReturnType<typeof createElement>) =>
      renderToStaticMarkup(createElement(LangProvider, null, node));

    const decorHtml = wrap(
      createElement(StageDecorSheet, {
        backdrop: 'grid',
        activeStamp: 'star',
        stamps: [{ id: '1', kind: 'star', x: 0, y: 0 }],
        showProtractor: true,
        onBackdrop: () => undefined,
        onStamp: () => undefined,
        onClearStamps: () => undefined,
        onToggleProtractor: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(decorHtml).toContain('Stage studio tools');
    expect(decorHtml).toContain('Math grid');

    const puzzleHtml = wrap(
      createElement(PuzzleMakerDialog, {
        defaultTitle: 'My star',
        code: 'REPEAT 5 [FD 90 RT 144]',
        onPlayPuzzle: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(puzzleHtml).toContain('Make a puzzle for a friend');
    expect(puzzleHtml).toContain('Copy puzzle link');

    const songsHtml = wrap(
      createElement(SongsDialog, {
        mode: 'coder',
        onPlay: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(songsHtml).toContain('Marimba');
    expect(songsHtml).toContain('Beat pad');
  });
});
