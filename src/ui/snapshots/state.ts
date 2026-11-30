export const SNAPSHOTS_KEY = 'gio.snapshots';
export const MAX_SNAPSHOTS = 10;

export interface SnapshotEntry {
  id: string;
  title: string;
  code: string;
  at: string;
}

function isValid(v: unknown): v is SnapshotEntry {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o['id'] === 'string' &&
    typeof o['title'] === 'string' &&
    typeof o['code'] === 'string' &&
    typeof o['at'] === 'string'
  );
}

export function parseSnapshots(raw: string | null): SnapshotEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValid).slice(0, MAX_SNAPSHOTS);
  } catch {
    return [];
  }
}

export function readSnapshots(): SnapshotEntry[] {
  try {
    return parseSnapshots(window.localStorage.getItem(SNAPSHOTS_KEY));
  } catch {
    return [];
  }
}

export function recordSnapshot(title: string, code: string): SnapshotEntry[] {
  const cleanCode = code.trim();
  if (!cleanCode) return readSnapshots();
  const cur = readSnapshots();
  if (cur[0]?.code === code) return cur;
  const entry: SnapshotEntry = {
    id: `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    title: title.trim() || 'My drawing',
    code,
    at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
  const next = [entry, ...cur].slice(0, MAX_SNAPSHOTS);
  try {
    window.localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors.
  }
  return next;
}

export function clearSnapshots(): void {
  try {
    window.localStorage.removeItem(SNAPSHOTS_KEY);
  } catch {
    // Ignore storage errors.
  }
}
