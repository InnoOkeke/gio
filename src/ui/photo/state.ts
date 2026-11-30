import type { PhotoChallenge, PhotoSource } from './analyze';

export const PHOTO_HISTORY_KEY = 'gio.photo';
export const PHOTO_OPEN_KEY = 'gio.photoOpen';
const MAX_HISTORY = 6;

const VALID_SOURCES: readonly PhotoSource[] = ['offline-match', 'offline-trace', 'vision'];

function isValidItem(v: unknown): v is PhotoChallenge {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o['id'] === 'string' &&
    typeof o['title'] === 'string' &&
    typeof o['goal'] === 'string' &&
    Array.isArray(o['hints']) &&
    o['hints'].length >= 3 &&
    typeof o['target'] === 'string' &&
    typeof o['color'] === 'string' &&
    typeof o['source'] === 'string' &&
    VALID_SOURCES.includes(o['source'] as PhotoSource) &&
    typeof o['exactCheck'] === 'boolean'
  );
}

/** Reads recent photo challenges from localStorage; never persists raw photo bytes. */
export function readPhotoHistory(): PhotoChallenge[] {
  try {
    const raw = window.localStorage.getItem(PHOTO_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidItem).slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

export function savePhotoHistory(item: PhotoChallenge): PhotoChallenge[] {
  const clean: PhotoChallenge = {
    id: item.id.startsWith('ph-') ? item.id : `ph-${item.id}`,
    title: item.title,
    goal: item.goal,
    hints: [item.hints[0], item.hints[1], item.hints[2]],
    target: item.target,
    color: item.color,
    source: item.source,
    exactCheck: item.exactCheck,
    ...(item.subject ? { subject: item.subject } : {}),
  };
  const next = [clean, ...readPhotoHistory().filter((x) => x.title !== clean.title || x.target !== clean.target)].slice(0, MAX_HISTORY);
  try {
    window.localStorage.setItem(PHOTO_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors.
  }
  return next;
}

export function clearPhotoHistory(): void {
  try {
    window.localStorage.removeItem(PHOTO_HISTORY_KEY);
  } catch {
    // Ignore storage errors.
  }
}

/** Hands off a photo challenge to Studio via sessionStorage without touching URL size or main bundle. */
export function queuePhotoForStudio(item: PhotoChallenge): void {
  const id = item.id.startsWith('ph-') ? item.id : `ph-${item.id}`;
  const payload = {
    id,
    title: item.title,
    goal: item.goal,
    hint: item.hints[0],
    target: item.target,
    exactCheck: item.exactCheck,
  };
  try {
    window.sessionStorage.setItem(PHOTO_OPEN_KEY, JSON.stringify(payload));
  } catch {
    // Ignore sessionStorage failures.
  }
}
