import fs from 'fs';
import os from 'os';
import path from 'path';
import type { Server } from 'http';
import type { AddressInfo } from 'net';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { parseA11y, readA11y, writeA11y } from '../src/ui/a11y/state';
import { encodeQrMatrix } from '../src/ui/classrooms/qr';
import SnapshotsDialog from '../src/ui/components/SnapshotsDialog';
import { LangProvider } from '../src/ui/lang';
import Classrooms from '../src/ui/pages/Classrooms';
import { clearSnapshots, MAX_SNAPSHOTS, readSnapshots, recordSnapshot } from '../src/ui/snapshots/state';

function memStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
}

describe('Wave 4: Classroom QR, A11y, Snapshots, and /api/health capabilities', () => {
  const prevWindow = globalThis.window;
  const prevDoc = globalThis.document;

  beforeAll(() => {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { localStorage: memStorage() },
    });
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { documentElement: { dataset: {} as Record<string, string | undefined> } },
    });
  });

  afterAll(() => {
    if (prevWindow === undefined) delete (globalThis as Record<string, unknown>)['window'];
    else Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
    if (prevDoc === undefined) delete (globalThis as Record<string, unknown>)['document'];
    else Object.defineProperty(globalThis, 'document', { configurable: true, value: prevDoc });
  });

  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset = {};
  });

  it('encodes valid QR matrices across URL lengths with finder patterns', () => {
    const v1 = encodeQrMatrix('giogame.fun/c1');
    expect(v1.length).toBe(21);
    expect(v1[0]!.length).toBe(21);
    expect(v1[0]![0]).toBe(true);
    expect(v1[0]![6]).toBe(true);
    expect(v1[6]![0]).toBe(true);
    expect(v1[3]![3]).toBe(true);

    const v2 = encodeQrMatrix('https://giogame.fun/c/ABCDEF');
    expect(v2.length).toBe(25);

    const longQr = encodeQrMatrix('https://giogame.fun/classrooms?code=ABCDEF&mode=little&lang=fr');
    expect(longQr.length).toBe(33);
    expect(longQr[0]![0]).toBe(true);
  });

  it('persists A11y preferences with clamped rate and DOM attributes', () => {
    const saved = writeA11y({ highContrast: true, dyslexiaFont: true, speechRate: 1.15 });
    expect(saved.highContrast).toBe(true);
    expect(document.documentElement.dataset['contrast']).toBe('high');
    expect(document.documentElement.dataset['dyslexia']).toBe('on');
    expect(readA11y().speechRate).toBe(1.15);

    expect(parseA11y('{"speechRate": 99}').speechRate).toBe(1.25);
    expect(parseA11y('invalid').highContrast).toBe(false);
    writeA11y({ highContrast: false, dyslexiaFont: false, speechRate: 0.95 });
    expect(document.documentElement.dataset['contrast']).toBeUndefined();
  });

  it('records, deduplicates, and caps drawing snapshots', () => {
    expect(recordSnapshot('Blank', '   ')).toEqual([]);
    recordSnapshot('Star', 'REPEAT 5 [FD 80 RT 144]');
    recordSnapshot('Star', 'REPEAT 5 [FD 80 RT 144]');
    expect(readSnapshots()).toHaveLength(1);

    for (let i = 0; i < MAX_SNAPSHOTS + 3; i++) {
      recordSnapshot(`Run ${i}`, `FD ${20 + i}`);
    }
    expect(readSnapshots()).toHaveLength(MAX_SNAPSHOTS);
    clearSnapshots();
    expect(readSnapshots()).toEqual([]);
  });

  it('renders SnapshotsDialog and Classrooms cleanly in SSR', () => {
    const snapHtml = renderToStaticMarkup(
      createElement(
        LangProvider,
        null,
        createElement(SnapshotsDialog, { onRestore: () => undefined, onClose: () => undefined }),
      ),
    );
    expect(snapHtml).toContain('Version history');

    const clsHtml = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(LangProvider, null, createElement(Classrooms)),
      ),
    );
    expect(clsHtml).toContain('id="classrooms-title"');
  });

  describe('/api/health capabilities', () => {
    let server: Server;
    let base = '';
    let tmpDir = '';

    beforeAll(async () => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gio-health-test-'));
      process.env['DB_PATH'] = path.join(tmpDir, 'health.db');
      process.env['AI_DAILY_LIMIT'] = '10';
      const { createApp } = await import('../src/api/app.js');
      await new Promise<void>((resolve) => {
        server = createApp().listen(0, '127.0.0.1', () => resolve());
      });
      base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });

    afterAll(async () => {
      if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
      const { db } = await import('../src/db/client.js');
      db.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    it('reports capability flags on /api/health', async () => {
      const res = await fetch(`${base}/api/health`);
      expect(res.status).toBe(200);
      const json = (await res.json()) as { success: boolean; data: { status: string; capabilities: { ai: boolean; vision: boolean } } };
      expect(json.success).toBe(true);
      expect(json.data.status).toBe('ok');
      expect(typeof json.data.capabilities.ai).toBe('boolean');
      expect(typeof json.data.capabilities.vision).toBe('boolean');
    });
  });
});
