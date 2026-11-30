export const BEDTIME_KEY = 'gio.bedtime';

export interface BedtimeState {
  minutes: number | null;
  startedAt: number | null;
  snoozedUntil: number | null;
}

const EMPTY: BedtimeState = { minutes: null, startedAt: null, snoozedUntil: null };

export function parseBedtime(raw: string | null): BedtimeState {
  if (!raw) return EMPTY;
  try {
    const o = JSON.parse(raw) as Partial<BedtimeState>;
    const minutes = typeof o.minutes === 'number' && [10, 15, 20, 30].includes(o.minutes) ? o.minutes : null;
    const startedAt = typeof o.startedAt === 'number' && Number.isFinite(o.startedAt) ? o.startedAt : null;
    const snoozedUntil = typeof o.snoozedUntil === 'number' && Number.isFinite(o.snoozedUntil) ? o.snoozedUntil : null;
    return { minutes, startedAt, snoozedUntil };
  } catch {
    return EMPTY;
  }
}

export function readBedtime(): BedtimeState {
  try {
    return parseBedtime(window.localStorage.getItem(BEDTIME_KEY));
  } catch {
    return EMPTY;
  }
}

function writeBedtime(next: BedtimeState): BedtimeState {
  try {
    if (next.minutes === null) window.localStorage.removeItem(BEDTIME_KEY);
    else window.localStorage.setItem(BEDTIME_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors.
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('gio-bedtime-change'));
  return next;
}

export function setBedtimeMinutes(minutes: number | null, nowMs = Date.now()): BedtimeState {
  if (minutes === null) return writeBedtime(EMPTY);
  return writeBedtime({ minutes, startedAt: nowMs, snoozedUntil: null });
}

export function snoozeBedtime(extraMinutes = 5, nowMs = Date.now()): BedtimeState {
  const cur = readBedtime();
  if (cur.minutes === null) return EMPTY;
  return writeBedtime({ ...cur, snoozedUntil: nowMs + extraMinutes * 60_000 });
}

export function isBedtimeDue(state: BedtimeState, nowMs = Date.now()): boolean {
  if (state.minutes === null || state.startedAt === null) return false;
  if (state.snoozedUntil !== null && nowMs < state.snoozedUntil) return false;
  return nowMs >= state.startedAt + state.minutes * 60_000;
}
