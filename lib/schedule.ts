/**
 * Admin-timezone schedule engine (PRD §3B).
 *
 * All "what day is it" decisions are made in the ADMIN's timezone via Intl —
 * never the server's local timezone. A quote cycle starts at `refreshTime`
 * in the admin timezone: before that wall-clock time, the cycle belongs to
 * the previous day.
 */

const DAY_MS = 86_400_000;
const REFRESH_TIME_RE = /^\d{2}:\d{2}$/;

export type ScheduleInfo = {
  /** Day (YYYY-MM-DD, admin timezone) the current quote cycle belongs to. */
  cycleKey: string;
  /** Epoch ms of the next refresh boundary (refreshTime in admin timezone). */
  nextRefreshAt: number;
};

/** FNV-1a 32-bit hash — deterministic seed for same-day picks. */
export function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

type TzParts = { year: number; month: number; day: number; hour: number; minute: number };

function partsInTz(date: Date, tz: string): TzParts {
  const dtf = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const map: Record<string, number> = {};
  for (const part of dtf.formatToParts(date)) {
    if (part.type !== "literal") map[part.type] = Number(part.value);
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour,
    minute: map.minute,
  };
}

function offsetMs(date: Date, tz: string): number {
  const p = partsInTz(date, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  return asUtc - date.getTime();
}

/** Epoch ms for a wall-clock time (Y/M/D HH:mm) interpreted in `tz`. */
function zonedTimeToUtc(
  year: number, month: number, day: number, hour: number, minute: number, tz: string,
): number {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const utc = guess - offsetMs(new Date(guess), tz);
  // Re-derive once to absorb DST boundaries at the guessed instant
  return guess - offsetMs(new Date(utc), tz);
}

/** YYYY-MM-DD of `date` in `tz`. */
export function dateInTz(date: Date, tz: string): string {
  const p = partsInTz(date, tz);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export function getScheduleInfo(timezone: string, refreshTime: string, now = new Date()): ScheduleInfo {
  const tz = timezone || "UTC";
  const time = REFRESH_TIME_RE.test(refreshTime) ? refreshTime : "00:00";
  const [hh, mm] = time.split(":").map(Number);

  const p = partsInTz(now, tz);
  const wallMinutes = p.hour * 60 + p.minute;
  const refreshMinutes = hh * 60 + mm;
  const beforeRefresh = wallMinutes < refreshMinutes;

  const cycleKey = beforeRefresh
    ? dateInTz(new Date(now.getTime() - DAY_MS), tz)
    : dateInTz(now, tz);

  const nextDayParts = beforeRefresh ? p : partsInTz(new Date(now.getTime() + DAY_MS), tz);
  const nextRefreshAt = zonedTimeToUtc(
    nextDayParts.year, nextDayParts.month, nextDayParts.day, hh, mm, tz,
  );

  return { cycleKey, nextRefreshAt };
}

/** Canonical day string (YYYY-MM-DD) of a stored UTC-midnight DateTime. */
export function storedDateToDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Deterministic index into a pool for a given seed string. */
export function pickIndex(seed: string, length: number): number {
  return length === 0 ? 0 : fnv1a(seed) % length;
}
