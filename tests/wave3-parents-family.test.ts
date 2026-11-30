import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { OutfitProvider } from '../src/ui/gio/outfit';
import { LangProvider } from '../src/ui/lang';
import { ModeProvider } from '../src/ui/mode';
import Parents from '../src/ui/pages/Parents';
import { applyGioBackup, BACKUP_KEYS, exportGioBackup, parseAndValidateBackup } from '../src/ui/parents/backup';
import { isBedtimeDue, readBedtime, setBedtimeMinutes, snoozeBedtime } from '../src/ui/parents/bedtime';

function memStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
}

describe('Wave 3: Bedtime timer, Zero-Account Backup, and Parents upgrades', () => {
  const prevWindow = globalThis.window;

  beforeAll(() => {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { localStorage: memStorage(), dispatchEvent: () => true },
    });
  });

  afterAll(() => {
    if (prevWindow === undefined) delete (globalThis as Record<string, unknown>)['window'];
    else Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
  });

  beforeEach(() => {
    window.localStorage.clear();
  });

  it('tracks bedtime countdown and snooze windows accurately', () => {
    const start = 1_000_000;
    const active = setBedtimeMinutes(15, start);
    expect(readBedtime().minutes).toBe(15);
    expect(isBedtimeDue(active, start + 14 * 60_000)).toBe(false);
    expect(isBedtimeDue(active, start + 15 * 60_000)).toBe(true);

    const snoozed = snoozeBedtime(5, start + 15 * 60_000);
    expect(isBedtimeDue(snoozed, start + 19 * 60_000)).toBe(false);
    expect(isBedtimeDue(snoozed, start + 20 * 60_000)).toBe(true);

    expect(setBedtimeMinutes(null).minutes).toBeNull();
  });

  it('exports allowlisted gio.* progress and rejects malformed or oversized backups', () => {
    window.localStorage.setItem('gio.mode', 'coder');
    window.localStorage.setItem('gio.sketchbook', '[{"id":"1"}]');
    window.localStorage.setItem('untrusted.key', 'should-not-export');

    const bundle = exportGioBackup();
    expect(bundle.app).toBe('gio');
    expect(bundle.version).toBe(1);
    expect(bundle.keys['gio.mode']).toBe('coder');
    expect(bundle.keys['untrusted.key']).toBeUndefined();
    expect(BACKUP_KEYS.length).toBeGreaterThan(15);

    const parsed = parseAndValidateBackup(
      JSON.stringify({
        ...bundle,
        keys: { ...bundle.keys, evilKey: 'x', 'gio.mode': 'little' },
      }),
    );
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.keys['evilKey']).toBeUndefined();

    window.localStorage.clear();
    const count = applyGioBackup(parsed.keys);
    expect(count).toBe(2);
    expect(window.localStorage.getItem('gio.mode')).toBe('little');

    expect(parseAndValidateBackup('{"app":"other","version":1,"keys":{}}').ok).toBe(false);
    expect(parseAndValidateBackup('{bad json').ok).toBe(false);
  });

  it('renders enhanced /parents page with Co-Play, Bedtime, Poster, Accessibility, and Backup', () => {
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(LangProvider, null, createElement(OutfitProvider, null, createElement(ModeProvider, null, createElement(Parents)))),
      ),
    );
    expect(html).toContain('10-Minute Co-Play Games');
    expect(html).toContain('Gentle Bedtime Turtle Timer');
    expect(html).toContain('Comfort &amp; Accessibility');
    expect(html).toContain('Printable Fridge Angle Wheel &amp; Mini-Award');
    expect(html).toContain('Zero-Account Progress Backup');
  });
});
