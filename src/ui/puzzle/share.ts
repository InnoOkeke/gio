import { check } from '../../logo/index.js';

export interface FriendPuzzlePayload {
  title: string;
  hint: string;
  target: string;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token: string): Uint8Array | null {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4);
  try {
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

export function encodeFriendPuzzle(payload: FriendPuzzlePayload): string {
  const clean: FriendPuzzlePayload = {
    title: payload.title.trim().slice(0, 60) || 'Friend puzzle',
    hint: payload.hint.trim().slice(0, 160),
    target: payload.target.trim().slice(0, 2500),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(clean));
  return toBase64Url(bytes);
}

export function decodeFriendPuzzle(token: string): FriendPuzzlePayload | null {
  if (!token || token.length > 4000) return null;
  const bytes = fromBase64Url(token);
  if (!bytes) return null;
  try {
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    if (typeof parsed['title'] !== 'string' || typeof parsed['target'] !== 'string') return null;
    const title = parsed['title'].trim().slice(0, 60);
    const hint = typeof parsed['hint'] === 'string' ? parsed['hint'].trim().slice(0, 160) : '';
    const target = parsed['target'].trim().slice(0, 2500);
    if (!title || !target) return null;
    const checked = check(target);
    if (!checked.ok) return null;
    return { title, hint, target };
  } catch {
    return null;
  }
}
