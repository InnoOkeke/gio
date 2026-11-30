export const BACKUP_KEYS = [
  'gio.mode',
  'gio.lang',
  'gio.progress',
  'gio.path',
  'gio.rewards',
  'gio.adventure',
  'gio.adventure.code',
  'gio.daily',
  'gio.parents',
  'gio.ghosts',
  'gio.mathland',
  'gio.seasonal',
  'gio.stories',
  'gio.classrooms',
  'gio.photo',
  'gio.sketchbook',
  'gio.snapshots',
  'gio.a11y',
  'gio.certificate',
  'gio.firstWin',
  'gio.bedtime',
  'gio.instrument',
] as const;

export type BackupKey = (typeof BACKUP_KEYS)[number];
const ALLOWED = new Set<string>(BACKUP_KEYS);
const MAX_BACKUP_BYTES = 512_000;

export interface GioBackupFile {
  app: 'gio';
  version: 1;
  exportedAt: string;
  keys: Record<string, string>;
}

export function exportGioBackup(): GioBackupFile {
  const keys: Record<string, string> = {};
  try {
    for (const k of BACKUP_KEYS) {
      const val = window.localStorage.getItem(k);
      if (val !== null) keys[k] = val;
    }
  } catch {
    // Ignore storage access errors.
  }
  return {
    app: 'gio',
    version: 1,
    exportedAt: new Date().toISOString(),
    keys,
  };
}

export function parseAndValidateBackup(raw: string): { ok: true; keys: Record<string, string> } | { ok: false; reason: string } {
  if (!raw || raw.length > MAX_BACKUP_BYTES) {
    return { ok: false, reason: 'size' };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<GioBackupFile>;
    if (parsed?.app !== 'gio' || parsed.version !== 1 || !parsed.keys || typeof parsed.keys !== 'object') {
      return { ok: false, reason: 'format' };
    }
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed.keys)) {
      if (ALLOWED.has(k) && typeof v === 'string') {
        clean[k] = v;
      }
    }
    return { ok: true, keys: clean };
  } catch {
    return { ok: false, reason: 'json' };
  }
}

export function applyGioBackup(keys: Record<string, string>): number {
  let count = 0;
  try {
    for (const [k, v] of Object.entries(keys)) {
      if (ALLOWED.has(k) && typeof v === 'string') {
        window.localStorage.setItem(k, v);
        count++;
      }
    }
  } catch {
    // Ignore storage access errors.
  }
  return count;
}
