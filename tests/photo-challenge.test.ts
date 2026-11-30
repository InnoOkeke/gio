import fs from 'fs';
import os from 'os';
import path from 'path';
import type { Server } from 'http';
import type { AddressInfo } from 'net';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseVisionResponse, validatePhotoTarget } from '../src/ai/photo-challenge.js';
import { check, execute, toBlocks } from '../src/logo/index.js';
import { OutfitProvider } from '../src/ui/gio/outfit';
import { LangProvider } from '../src/ui/lang';
import { ModeProvider } from '../src/ui/mode';
import PhotoChallenge from '../src/ui/pages/PhotoChallenge';
import {
  analyzeImageData,
  buildPresetChallenge,
  closestLogoColor,
  matchSubjectFromLabel,
  PHOTO_SAMPLES,
  traceOutlineLogo,
} from '../src/ui/photo/analyze';

function makeCircleRgba(width: number, height: number, rgb: [number, number, number]): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  const cx = width / 2;
  const cy = height / 2;
  const r = Math.min(width, height) * 0.28;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const inside = Math.hypot(x - cx, y - cy) <= r;
      data[i] = inside ? rgb[0] : 255;
      data[i + 1] = inside ? rgb[1] : 255;
      data[i + 2] = inside ? rgb[2] : 255;
      data[i + 3] = 255;
    }
  }
  return data;
}

describe('photo challenge offline analyzer & samples', () => {
  it('maps RGB colours and localized labels accurately', () => {
    expect(closestLogoColor(230, 50, 50)).toBe('red');
    expect(closestLogoColor(35, 165, 90)).toBe('green');
    expect(closestLogoColor(40, 120, 240)).toBe('blue');

    expect(matchSubjectFromLabel('Red brick house')).toBe('house');
    expect(matchSubjectFromLabel('une belle fleur')).toBe('flower');
    expect(matchSubjectFromLabel('Bandera verde')).toBe('flag');
    expect(matchSubjectFromLabel('sailboat')).toBe('boat');
    expect(matchSubjectFromLabel('')).toBeNull();
  });

  it('produces valid Logo and Little Turtles blocks for every built-in sample', () => {
    expect(PHOTO_SAMPLES).toHaveLength(6);
    for (const sample of PHOTO_SAMPLES) {
      for (const mode of ['coder', 'little'] as const) {
        const challenge = buildPresetChallenge(sample.id, { mode, lang: 'en' });
        expect(challenge.id.startsWith('ph-')).toBe(true);
        const exec = execute(challenge.target);
        expect(exec.ok, `${sample.id} (${mode}) executes`).toBe(true);
        if (exec.ok) {
          expect(exec.result.events.some((e) => e.type === 'line'), `${sample.id} draws`).toBe(true);
        }
        if (mode === 'little') {
          const checked = check(challenge.target);
          expect(checked.ok).toBe(true);
          if (checked.ok) {
            expect(toBlocks(checked.program).ok, `${sample.id} little -> toBlocks`).toBe(true);
          }
        }
      }
    }
  });

  it('analyzes and traces synthetic RGBA buffers in both coder and little modes', () => {
    const yellowCircle = makeCircleRgba(48, 48, [246, 204, 42]);
    const analyzed = analyzeImageData(yellowCircle, 48, 48, { mode: 'coder', lang: 'en' });
    expect(analyzed.color).toBe('yellow');
    expect(analyzed.subject).toBe('sun');

    const withLabel = analyzeImageData(yellowCircle, 48, 48, { label: 'flower', mode: 'little', lang: 'fr' });
    expect(withLabel.subject).toBe('flower');
    expect(withLabel.title).toBe('Fleur');

    const coderTrace = traceOutlineLogo(yellowCircle, 48, 48, 'yellow', 'coder');
    expect(coderTrace).toContain('SETXY');
    expect(execute(coderTrace).ok).toBe(true);

    const littleTrace = traceOutlineLogo(yellowCircle, 48, 48, 'yellow', 'little');
    const checked = check(littleTrace);
    expect(checked.ok).toBe(true);
    if (checked.ok) {
      expect(toBlocks(checked.program).ok).toBe(true);
    }
    expect(execute(littleTrace).ok).toBe(true);
  });
});

describe('vision payload parser & target validator', () => {
  it('parses strict JSON, fenced JSON, unsafe markers, and rejects malformed output', () => {
    const ok = parseVisionResponse('```json\n{"safe":true,"title":"Leaf","goal":"Draw this leaf.","hints":["1","2","3"],"color":"green","target":"FD 80"}\n```');
    expect(ok).toEqual({
      safe: true,
      title: 'Leaf',
      goal: 'Draw this leaf.',
      hints: ['1', '2', '3'],
      color: 'green',
      target: 'FD 80',
    });

    expect(parseVisionResponse('{"safe": false}')).toEqual({ safe: false });
    expect(parseVisionResponse('not valid json')).toBeNull();
  });

  it('enforces safe canvas bounds and Little Turtles block dialect', () => {
    expect(validatePhotoTarget('REPEAT 4 [FD 80 RT 90]', 'code')).toBeNull();
    expect(validatePhotoTarget('REPEAT 4 [FD 80 RT 90]', 'blocks')).toBeNull();
    expect(validatePhotoTarget('FD 500', 'code')).toContain('outside safe bounds');
    expect(validatePhotoTarget('SETXY 40 40', 'blocks')).toContain('Little Turtles blocks');
  });
});

describe('POST /api/ai/photo & /photo SSR', () => {
  let server: Server;
  let base = '';
  let tmpDir = '';
  let prevVision: string | undefined;

  beforeAll(async () => {
    prevVision = process.env['BEDROCK_VISION_MODEL_ID'];
    delete process.env['BEDROCK_VISION_MODEL_ID'];
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gio-photo-test-'));
    process.env['DB_PATH'] = path.join(tmpDir, 'photo.db');
    process.env['AI_DAILY_LIMIT'] = '1';
    const { createApp } = await import('../src/api/app.js');
    await new Promise<void>((resolve) => {
      server = createApp().listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    base = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    if (prevVision !== undefined) process.env['BEDROCK_VISION_MODEL_ID'] = prevVision;
    else delete process.env['BEDROCK_VISION_MODEL_ID'];
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
    const { db } = await import('../src/db/client.js');
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('returns 501 vision_unconfigured without consuming daily cap and validates bad image URLs', async () => {
    const validBody = {
      image: 'data:image/jpeg;base64,' + 'A'.repeat(40),
      style: 'code',
    };
    const r1 = await fetch(`${base}/api/ai/photo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validBody),
    });
    expect(r1.status).toBe(501);
    const j1 = (await r1.json()) as { code?: string };
    expect(j1.code).toBe('vision_unconfigured');

    // Second request still gets 501 rather than 429 because requireVision runs before siteCap.
    const r2 = await fetch(`${base}/api/ai/photo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validBody),
    });
    expect(r2.status).toBe(501);

    const bad = await fetch(`${base}/api/ai/photo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: 'not-a-data-url', style: 'code' }),
    });
    expect(bad.status).toBe(400);
  });

  it('renders /photo cleanly in SSR markup', () => {
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(
          LangProvider,
          null,
          createElement(
            OutfitProvider,
            null,
            createElement(ModeProvider, null, createElement(PhotoChallenge)),
          ),
        ),
      ),
    );
    expect(html).toContain('id="photo-title"');
    expect(html).toContain('House');
    expect(html).toContain('Sailboat');
    expect(html).toContain('Draw in Studio');
  });
});
