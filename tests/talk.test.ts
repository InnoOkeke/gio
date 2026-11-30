import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { check } from '../src/logo/index.js';
import { OutfitProvider } from '../src/ui/gio/outfit';
import { LangProvider } from '../src/ui/lang';
import TalkDialog from '../src/ui/components/TalkDialog';
import { analyzeCode, praiseCode, respondToTalk, talkGreeting } from '../src/ui/talk/engine';

describe('Talk with Gio engine', () => {
  it('analyzes Logo constructs and praises REPEAT, TO, IF, CIRCLE, and FILL specifically', () => {
    expect(analyzeCode('').empty).toBe(true);
    expect(analyzeCode('REPEAT 4 [FD 50 RT 90]').hasRepeat).toBe(true);
    expect(analyzeCode('REPEAT 4 [REPEAT 3 [FD 30 RT 120] RT 90]').hasNestedRepeat).toBe(true);
    expect(analyzeCode('TO BOX\nFD 40\nEND\nBOX').hasTo).toBe(true);
    expect(analyzeCode('MAKE "x 1\nIF :x = 1 [FD 40]').hasIf).toBe(true);
    expect(analyzeCode('CIRCLE 40\nFILL').hasFill).toBe(true);

    for (const lang of ['en', 'pcm', 'fr', 'es'] as const) {
      expect(praiseCode('REPEAT 4 [FD 50 RT 90]', lang)).toContain('REPEAT');
      expect(praiseCode('TO BOX\nFD 40\nEND', lang)).toContain('TO');
      expect(praiseCode('MAKE "x 1\nIF :x = 1 [FD 40]', lang)).toContain('IF');
      expect(praiseCode('SETPENCOLOR "red\nCIRCLE 30\nFILL', lang)).toContain('FILL');
    }
  });

  it('greets appropriately for quests, existing code, and blank canvases', () => {
    const qTurn = talkGreeting({
      code: '',
      mode: 'little',
      lang: 'en',
      quest: { title: 'Square', goal: 'Draw a square', hint: 'REPEAT 4 [FD 80 RT 90]' },
      hintStep: 0,
      online: false,
    });
    expect(qTurn.reply).toContain('Square');
    expect(qTurn.action.kind).toBe('none');

    const cTurn = talkGreeting({
      code: 'REPEAT 4 [FD 60 RT 90]',
      mode: 'coder',
      lang: 'en',
      hintStep: 0,
      online: false,
    });
    expect(cTurn.reply).toContain('REPEAT');
    expect(cTurn.mood).toBe('happy');
  });

  it('handles moves, turns, colours, shapes, tutor hint ladder, controls, and offline fallback', () => {
    const base = { code: '', mode: 'little' as const, lang: 'en' as const, hintStep: 0, online: false };

    const fwd = respondToTalk('forward 75', base);
    expect(fwd.action).toEqual({ kind: 'append', logo: 'FD 75' });

    const frRight = respondToTalk('droite 60', { ...base, lang: 'fr' });
    expect(frRight.action.kind).toBe('append');
    if (frRight.action.kind === 'append') {
      expect(check(frRight.action.logo).ok).toBe(true);
    }

    const col = respondToTalk('switch to purple please', base);
    expect(col.action).toEqual({ kind: 'append', logo: 'SETPENCOLOR "purple' });

    const star = respondToTalk('draw a star', base);
    expect(star.action.kind).toBe('replace');
    if (star.action.kind === 'replace') {
      expect(check(star.action.logo).ok).toBe(true);
    }

    expect(respondToTalk('run', base).action).toEqual({ kind: 'run' });
    expect(respondToTalk('clear', base).action).toEqual({ kind: 'clear' });
    expect(respondToTalk('undo', base).action).toEqual({ kind: 'undo' });

    // 3-step spoken tutor hint ladder
    const qCtx = {
      ...base,
      quest: { title: 'Star', goal: 'Draw a 5-point star', hint: 'REPEAT 5 [FD 80 RT 144]' },
    };
    const h1 = respondToTalk("I'm stuck", { ...qCtx, hintStep: 0 });
    expect(h1.nextHintStep).toBe(1);
    const h2 = respondToTalk('hint', { ...qCtx, hintStep: h1.nextHintStep });
    expect(h2.nextHintStep).toBe(2);
    const h3 = respondToTalk('help', { ...qCtx, hintStep: h2.nextHintStep });
    expect(h3.reply).toContain('REPEAT 5 [FD 80 RT 144]');

    // Open-ended online vs offline
    const ai = respondToTalk('draw me a tall palm tree by the river', { ...base, online: true });
    expect(ai.action).toEqual({ kind: 'ask-ai', prompt: 'draw me a tall palm tree by the river' });
    const off = respondToTalk('draw me a tall palm tree by the river', { ...base, online: false });
    expect(off.action.kind).toBe('none');
  });

  it('renders TalkDialog in SSR markup', () => {
    const html = renderToStaticMarkup(
      createElement(
        LangProvider,
        null,
        createElement(
          OutfitProvider,
          null,
          createElement(TalkDialog, {
            mode: 'little',
            code: '',
            online: true,
            onAppend: () => {},
            onReplace: () => {},
            onRun: () => {},
            onClear: () => {},
            onUndo: () => {},
            onAskAi: () => {},
            onClose: () => {},
          }),
        ),
      ),
    );
    expect(html).toContain('Talk with Gio');
  });
});
