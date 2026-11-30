import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { OutfitProvider } from '../src/ui/gio/outfit';
import { LangProvider } from '../src/ui/lang';
import ArFloor, { AR_PRESETS, buildFloorPath } from '../src/ui/pages/ArFloor';

describe('AR floor turtle path builder and SSR', () => {
  it('converts all AR presets into floor segments and valid end poses', () => {
    expect(AR_PRESETS).toHaveLength(4);
    for (const preset of AR_PRESETS) {
      const path = buildFloorPath(preset.code);
      expect(path.ok, `${preset.id} builds`).toBe(true);
      expect(path.segments.length, `${preset.id} draws segments`).toBeGreaterThan(0);
    }

    const cleared = buildFloorPath('FD 50 CS FD 20');
    expect(cleared.ok).toBe(true);
    expect(cleared.segments).toHaveLength(1);

    expect(buildFloorPath('UNKNOWNCMD 123').ok).toBe(false);
  });

  it('renders /ar with floor stage and camera button in SSR markup', () => {
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(
          LangProvider,
          null,
          createElement(OutfitProvider, null, createElement(ArFloor)),
        ),
      ),
    );
    expect(html).toContain('id="ar-title"');
    expect(html).toContain('Start camera');
    expect(html).toContain('Replay');
  });
});
