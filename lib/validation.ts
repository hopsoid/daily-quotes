import { ScheduleType } from "@/generated/prisma/client";

export const SCHEDULE_TYPES = Object.values(ScheduleType);

export function isScheduleType(value: unknown): value is ScheduleType {
  return typeof value === "string" && SCHEDULE_TYPES.includes(value as ScheduleType);
}

/** HH:mm (00:00–23:59). */
export function isValidRefreshTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function isValidTimezone(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** "YYYY-MM-DD" → UTC-midnight Date (the storage convention), else null. */
export function dayToUtcMidnight(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function dayString(date: Date | null | undefined): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}
