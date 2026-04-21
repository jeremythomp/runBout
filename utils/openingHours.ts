/**
 * Single source of truth for facility opening hours.
 *
 * Canonical storage format in Firestore:
 *   openingHours: {
 *     Monday: { isOpen: boolean, openTime: "HH:MM", closeTime: "HH:MM" },
 *     ... Sunday
 *   }
 *
 * All day keys are Title-case English ("Monday" … "Sunday").
 * Times are stored as zero-padded 24-hour strings.
 * Legacy 12-hour AM/PM inputs are parsed tolerantly on read so existing data
 * keeps working; writes always canonicalize to 24-hour.
 */

export const WEEKDAY_KEYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export type WeekdayKey = (typeof WEEKDAY_KEYS)[number];

/** Monday-first week ordering for display lists. */
export const ORDERED_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export interface DaySchedule {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export type OpeningHours = Partial<Record<WeekdayKey, DaySchedule>>;

/**
 * Parse a time into minutes-from-midnight.
 * Accepts:
 *   - 24-hour strings: "09:00", "9:00", "22:30"
 *   - 12-hour strings: "9:00 AM", "09:00 AM", "10:30 PM"
 *   - Date objects (uses local hours / minutes)
 * Returns null for anything unrecognizable.
 */
export function parseTimeToMinutes(input: string | Date | undefined | null): number | null {
  if (input == null) return null;

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return input.getHours() * 60 + input.getMinutes();
  }

  const raw = String(input).trim().toUpperCase();
  if (!raw) return null;

  const twelveHour = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (twelveHour) {
    let hour = Number(twelveHour[1]);
    const minute = Number(twelveHour[2]);
    const period = twelveHour[3];
    if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
    if (period === "AM") hour = hour === 12 ? 0 : hour;
    else hour = hour === 12 ? 12 : hour + 12;
    return hour * 60 + minute;
  }

  const twentyFour = raw.match(/^(\d{1,2}):(\d{2})$/);
  if (twentyFour) {
    const hour = Number(twentyFour[1]);
    const minute = Number(twentyFour[2]);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
    return hour * 60 + minute;
  }

  return null;
}

/**
 * Normalize any accepted input to a 24-hour "HH:MM" string.
 * Throws nothing — returns the original string when unparseable so we don't
 * silently lose user data. Prefer validating via schemas before calling.
 */
export function canonicalize(input: string | Date): string {
  const minutes = parseTimeToMinutes(input);
  if (minutes === null) return typeof input === "string" ? input : "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Format any accepted input as "h:mm AM" / "h:mm PM" for display.
 * Returns the original string when unparseable.
 */
export function formatTimeDisplay(input: string | Date | undefined | null): string {
  const minutes = parseTimeToMinutes(input);
  if (minutes === null) return typeof input === "string" ? input : "";
  const total = ((minutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const hour24 = Math.floor(total / 60);
  const minute = total % 60;
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
}

/**
 * Returns whether a facility is open at a given moment for the given day's schedule.
 * - null if schedule is missing or times can't be parsed.
 * - false if isOpen=false or current time is outside the window.
 * - true if inside the [openTime, closeTime) window.
 * Does not currently handle overnight windows (close < open).
 */
export function isOpenAt(schedule: DaySchedule | undefined, at: Date = new Date()): boolean | null {
  if (!schedule) return null;
  if (!schedule.isOpen) return false;

  const open = parseTimeToMinutes(schedule.openTime);
  const close = parseTimeToMinutes(schedule.closeTime);
  if (open === null || close === null) return null;

  const current = at.getHours() * 60 + at.getMinutes();
  return current >= open && current < close;
}

/** Returns the WEEKDAY_KEYS entry matching `at` (or now). */
export function todayKey(at: Date = new Date()): WeekdayKey {
  return WEEKDAY_KEYS[at.getDay()];
}

/**
 * Normalize a raw openingHours map:
 *   - Keep only keys that match Monday…Sunday (drops "Bank Holidays" etc.).
 *   - Coerce openTime / closeTime to canonical "HH:MM" 24-hour when parseable.
 *   - Keep isOpen boolean.
 * Returns an empty object if input isn't an object.
 */
export function normalizeOpeningHours(raw: unknown): OpeningHours {
  if (!raw || typeof raw !== "object") return {};
  const result: OpeningHours = {};
  for (const day of ORDERED_WEEK) {
    const entry = (raw as Record<string, unknown>)[day];
    if (!entry || typeof entry !== "object") continue;
    const e = entry as Partial<DaySchedule>;
    const openTime = typeof e.openTime === "string" ? canonicalize(e.openTime) : "";
    const closeTime = typeof e.closeTime === "string" ? canonicalize(e.closeTime) : "";
    result[day] = {
      isOpen: Boolean(e.isOpen),
      openTime,
      closeTime,
    };
  }
  return result;
}
