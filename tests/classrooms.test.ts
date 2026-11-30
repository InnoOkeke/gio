import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { Server } from 'http';
import type { AddressInfo } from 'net';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { OutfitProvider } from '../src/ui/gio/outfit';
import { LangProvider } from '../src/ui/lang';
import Classrooms from '../src/ui/pages/Classrooms';
import { emptyClassrooms, parseClassrooms, rememberClass, setStudentName } from '../src/ui/classrooms/state';

let server: Server;
let base = '';
let tmpDir = '';

async function call<T = unknown>(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(`${base}${url}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json()) as { success: boolean; data: T; error?: unknown } };
}

beforeAll(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gio-class-test-'));
  process.env['DB_PATH'] = path.join(tmpDir, 'nested', 'classrooms.db');
  process.env['AI_DAILY_LIMIT'] = '2';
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

describe('Classrooms API lifecycle', () => {
  it('creates an account-free class, accepts student gallery submissions, enforces teacherKey on challenges/removals, and blocks bad words', async () => {
    const blockedCreate = await call('POST', '/api/classrooms', { name: 'shit class' });
    expect(blockedCreate.status).toBe(400);

    const created = await call<{ code: string; name: string; teacherKey: string; studentCount: number }>('POST', '/api/classrooms', {
      name: 'Year 4 Turtles',
    });
    expect(created.status).toBe(201);
    expect(created.json.data.code).toMatch(/^[A-Z0-9]{6}$/);
    const { code, teacherKey } = created.json.data;
    expect(teacherKey).toMatch(/^[0-9a-f-]{36}$/);

    // Public read never leaks teacherKey.
    const fetched = await call<Record<string, unknown>>('GET', `/api/classrooms/${code.toLowerCase()}`);
    expect(fetched.status).toBe(200);
    expect(fetched.json.data['teacherKey']).toBeUndefined();
    expect(fetched.json.data['id']).toBeUndefined();

    // Missing class code returns 404.
    const missing = await call('POST', '/api/classrooms/ZZZZ99/submissions', {
      studentName: 'Ada',
      title: 'Star',
      code: 'REPEAT 5 [FD 80 RT 144]',
    });
    expect(missing.status).toBe(404);

    // Blocked words in student nickname or title rejected.
    const badSub = await call('POST', `/api/classrooms/${code}/submissions`, {
      studentName: 'shit',
      title: 'Star',
      code: 'FD 50',
    });
    expect(badSub.status).toBe(400);

    // Classmates can read comments in shared code, so a bad word there is turned away too; a variable name is not.
    const other = await call<{ code: string }>('POST', '/api/classrooms', { name: 'Comment check class' });
    expect(other.status).toBe(201);
    const otherCode = other.json.data!.code;
    const badComment = await call('POST', `/api/classrooms/${otherCode}/submissions`, {
      studentName: 'Bo',
      title: 'Square',
      code: 'REPEAT 4 [FD 50 RT 90] ; shit',
    });
    expect(badComment.status).toBe(400);
    const okName = await call('POST', `/api/classrooms/${otherCode}/submissions`, {
      studentName: 'Cy',
      title: 'Lines',
      code: 'MAKE "ass 5\nFD :ass',
    });
    expect(okName.status).toBe(201);

    // Valid submissions increment studentCount & appear newest-first.
    const sub1 = await call<{ id: string }>('POST', `/api/classrooms/${code}/submissions`, {
      studentName: 'Ada',
      title: 'Blue Star',
      code: 'SETPENCOLOR "blue\nREPEAT 5 [FD 80 RT 144]',
    });
    expect(sub1.status).toBe(201);
    await call('POST', `/api/classrooms/${code}/submissions`, {
      studentName: 'Tunde',
      title: 'Triangle',
      code: 'REPEAT 3 [FD 80 RT 120]',
    });

    const afterSubs = await call<{ submissions: { id: string; title: string }[]; studentCount: number }>('GET', `/api/classrooms/${code}`);
    expect(afterSubs.json.data.studentCount).toBe(2);
    expect(afterSubs.json.data.submissions).toHaveLength(2);

    // Challenge updates require the right teacherKey.
    const wrongCh = await call('PUT', `/api/classrooms/${code}/challenge`, {
      title: 'Hexagon',
      goal: 'Draw 6 sides',
      starter: 'REPEAT 6 [FD 50 RT 60]',
    }, { 'X-Teacher-Key': '00000000-0000-4000-8000-000000000000' });
    expect(wrongCh.status).toBe(404);

    const okCh = await call<{ challenge: { title: string; goal: string; starter: string } | null }>(
      'PUT',
      `/api/classrooms/${code}/challenge`,
      { title: 'Hexagon', goal: 'Draw 6 sides', starter: 'REPEAT 6 [FD 50 RT 60]' },
      { 'X-Teacher-Key': teacherKey },
    );
    expect(okCh.status).toBe(200);
    expect(okCh.json.data.challenge?.title).toBe('Hexagon');

    // Deletion requires teacherKey.
    const wrongDel = await call('DELETE', `/api/classrooms/${code}/submissions/${sub1.json.data.id}`, undefined, {
      'X-Teacher-Key': '00000000-0000-4000-8000-000000000000',
    });
    expect(wrongDel.status).toBe(404);

    const okDel = await call('DELETE', `/api/classrooms/${code}/submissions/${sub1.json.data.id}`, undefined, {
      'X-Teacher-Key': teacherKey,
    });
    expect(okDel.status).toBe(200);

    const afterDel = await call<{ submissions: unknown[]; studentCount: number }>('GET', `/api/classrooms/${code}`);
    expect(afterDel.json.data.submissions).toHaveLength(1);
    expect(afterDel.json.data.studentCount).toBe(1);
  });
});

describe('Classrooms local state and /classrooms SSR', () => {
  it('parses tolerantly, remembers classes + teacher keys, and renders /classrooms SSR', () => {
    expect(parseClassrooms(null)).toEqual(emptyClassrooms());
    expect(parseClassrooms('{bad')).toEqual(emptyClassrooms());

    let s = rememberClass(emptyClassrooms(), 'K7M2XP', 'Year 4', '00000000-0000-4000-8000-000000000000');
    s = setStudentName(s, 'Ada');
    expect(s.recent[0]).toEqual({ code: 'K7M2XP', name: 'Year 4' });
    expect(s.teacherKeys['K7M2XP']).toBe('00000000-0000-4000-8000-000000000000');
    expect(s.studentName).toBe('Ada');
    expect(parseClassrooms(JSON.stringify(s))).toEqual(s);

    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(
          LangProvider,
          null,
          createElement(OutfitProvider, null, createElement(Classrooms)),
        ),
      ),
    );
    expect(html).toContain('Classrooms &amp; teacher dashboard');
    expect(html).toContain('Join a classroom');
    expect(html).toContain('Create a classroom');
  });
});
