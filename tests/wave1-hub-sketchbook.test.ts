import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { OutfitProvider } from '../src/ui/gio/outfit';
import { LangProvider } from '../src/ui/lang';
import { ModeProvider } from '../src/ui/mode';
import Explore from '../src/ui/pages/Explore';
import Sketchbook from '../src/ui/pages/Sketchbook';
import {
  deleteSketch,
  duplicateSketch,
  MAX_SKETCHES,
  parseSketchbook,
  queueSketchForStudio,
  readSketchbook,
  saveToSketchbook,
  SKETCHBOOK_KEY,
  SKETCHBOOK_OPEN_KEY,
} from '../src/ui/sketchbook/state';

function memStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
}

describe('Wave 1: Sketchbook state & Hub/Sketchbook SSR', () => {
  const prevWindow = globalThis.window;

  beforeAll(() => {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { localStorage: memStorage(), sessionStorage: memStorage() },
    });
  });

  afterAll(() => {
    if (prevWindow === undefined) delete (globalThis as Record<string, unknown>)['window'];
    else Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
  });

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('saves, updates, duplicates, deletes, and caps drawings at MAX_SKETCHES', () => {
    const first = saveToSketchbook({ title: 'Square', code: 'REPEAT 4 [FD 80 RT 90]', mode: 'coder', backdrop: 'grid' });
    expect(first.items).toHaveLength(1);
    expect(readSketchbook()[0]!.backdrop).toBe('grid');

    const duped = duplicateSketch(first.saved.id, 'Copy');
    expect(duped).toHaveLength(2);
    expect(duped[0]!.title).toBe('Square (Copy)');

    const afterDelete = deleteSketch(first.saved.id);
    expect(afterDelete).toHaveLength(1);

    for (let i = 0; i < MAX_SKETCHES + 5; i++) {
      saveToSketchbook({ title: `Art ${i}`, code: `FD ${i + 10}`, mode: 'little' });
    }
    expect(readSketchbook()).toHaveLength(MAX_SKETCHES);

    window.localStorage.setItem(SKETCHBOOK_KEY, 'not-json');
    expect(parseSketchbook(window.localStorage.getItem(SKETCHBOOK_KEY))).toEqual([]);

    queueSketchForStudio(duped[0]!);
    const queued = JSON.parse(window.sessionStorage.getItem(SKETCHBOOK_OPEN_KEY) ?? '{}') as { title?: string; backdrop?: string };
    expect(queued.title).toBe('Square (Copy)');
  });

  it('renders /explore and /sketchbook cleanly in SSR', () => {
    const exploreHtml = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(LangProvider, null, createElement(OutfitProvider, null, createElement(ModeProvider, null, createElement(Explore)))),
      ),
    );
    expect(exploreHtml).toContain('id="explore-title"');
    expect(exploreHtml).toContain('/sketchbook');
    expect(exploreHtml).toContain('/photo');

    const sketchHtml = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(LangProvider, null, createElement(OutfitProvider, null, createElement(ModeProvider, null, createElement(Sketchbook)))),
      ),
    );
    expect(sketchHtml).toContain('id="sketchbook-title"');
    expect(sketchHtml).toContain('Print Mini Art Book');
  });
});
