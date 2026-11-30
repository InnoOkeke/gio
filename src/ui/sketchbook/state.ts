import type { AgeMode } from '../mode';

export const SKETCHBOOK_KEY = 'gio.sketchbook';
export const SKETCHBOOK_OPEN_KEY = 'gio.sketchOpen';
export const MAX_SKETCHES = 40;

export interface SketchItem {
  id: string;
  title: string;
  code: string;
  mode: AgeMode;
  backdrop?: string;
  savedAt: string;
}

function isValidSketch(v: unknown): v is SketchItem {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o['id'] === 'string' &&
    typeof o['title'] === 'string' &&
    typeof o['code'] === 'string' &&
    (o['mode'] === 'little' || o['mode'] === 'coder') &&
    typeof o['savedAt'] === 'string'
  );
}

export function parseSketchbook(raw: string | null): SketchItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSketch).slice(0, MAX_SKETCHES);
  } catch {
    return [];
  }
}

export function readSketchbook(): SketchItem[] {
  try {
    return parseSketchbook(window.localStorage.getItem(SKETCHBOOK_KEY));
  } catch {
    return [];
  }
}

function writeSketchbook(items: SketchItem[]): SketchItem[] {
  const sliced = items.slice(0, MAX_SKETCHES);
  try {
    window.localStorage.setItem(SKETCHBOOK_KEY, JSON.stringify(sliced));
  } catch {
    // Ignore storage quota errors.
  }
  return sliced;
}

export function saveToSketchbook(input: {
  id?: string;
  title: string;
  code: string;
  mode: AgeMode;
  backdrop?: string;
}): { items: SketchItem[]; saved: SketchItem } {
  const current = readSketchbook();
  const id = input.id ?? `sk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const item: SketchItem = {
    id,
    title: input.title.trim() || 'My drawing',
    code: input.code,
    mode: input.mode,
    ...(input.backdrop ? { backdrop: input.backdrop } : {}),
    savedAt: new Date().toISOString().slice(0, 10),
  };
  const next = [item, ...current.filter((x) => x.id !== id)].slice(0, MAX_SKETCHES);
  return { items: writeSketchbook(next), saved: item };
}

export function duplicateSketch(id: string, suffix = 'Remix'): SketchItem[] {
  const current = readSketchbook();
  const orig = current.find((x) => x.id === id);
  if (!orig) return current;
  const copy: SketchItem = {
    ...orig,
    id: `sk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: `${orig.title} (${suffix})`.slice(0, 80),
    savedAt: new Date().toISOString().slice(0, 10),
  };
  return writeSketchbook([copy, ...current]);
}

export function deleteSketch(id: string): SketchItem[] {
  const current = readSketchbook();
  return writeSketchbook(current.filter((x) => x.id !== id));
}

export function queueSketchForStudio(item: SketchItem): void {
  try {
    window.sessionStorage.setItem(
      SKETCHBOOK_OPEN_KEY,
      JSON.stringify({
        title: item.title,
        code: item.code,
        mode: item.mode,
        backdrop: item.backdrop ?? 'plain',
      }),
    );
  } catch {
    // Ignore sessionStorage failures.
  }
}

export function readDraftForSketchbook(): { title: string; code: string } | null {
  try {
    const raw = window.localStorage.getItem('gio.draft');
    if (!raw) return null;
    const d = JSON.parse(raw) as { title?: unknown; code?: unknown };
    if (typeof d.code !== 'string' || !d.code.trim()) return null;
    return {
      title: typeof d.title === 'string' && d.title.trim() ? d.title.trim() : 'My drawing',
      code: d.code,
    };
  } catch {
    return null;
  }
}
