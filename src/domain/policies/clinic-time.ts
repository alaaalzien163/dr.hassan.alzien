import { isValidTimeZone } from "./clinic-settings";

export interface ZonedDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export interface ClinicDayBounds {
  /** First instant of the clinic-local day (inclusive). */
  start: Date;
  /** First instant of the next clinic-local day (exclusive). */
  end: Date;
}

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_ONLY_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatterCache.get(timeZone);

  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatterCache.set(timeZone, formatter);
  }

  return formatter;
}

/** Reads the wall-clock parts of an instant in the clinic timezone. */
export function getZonedDateTimeParts(
  date: Date,
  timeZone: string,
): ZonedDateTimeParts {
  const values: Record<string, string> = {};

  for (const part of getFormatter(timeZone).formatToParts(date)) {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  }

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
    second: Number(values.second),
  };
}

function getOffsetMilliseconds(date: Date, timeZone: string): number {
  const parts = getZonedDateTimeParts(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );

  // Milliseconds are dropped on both sides so the offset is stable.
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * Converts clinic-local wall-clock parts to a UTC instant.
 *
 * The offset is applied twice so DST transitions resolve to the closest valid
 * instant. Ambiguous or skipped local midnights are rare but handled without
 * ever falling back to the server timezone.
 */
function zonedPartsToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): Date {
  const target = Date.UTC(year, month - 1, day, hour, minute, 0);
  const firstGuess = target - getOffsetMilliseconds(new Date(target), timeZone);
  const refined = target - getOffsetMilliseconds(new Date(firstGuess), timeZone);

  return new Date(refined);
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function formatDateOnly(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function parseDateOnly(
  value: string,
): { year: number; month: number; day: number } | null {
  const match = DATE_ONLY_PATTERN.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));

  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Returns the exact UTC boundaries of a clinic-local calendar date, or null
 * when the date is malformed. Invalid timezones throw, so callers must validate
 * the setting first.
 */
export function getClinicDayBoundsForDate(
  dateOnly: string,
  timeZone: string,
): ClinicDayBounds | null {
  if (!isValidTimeZone(timeZone)) {
    throw new RangeError("invalid_time_zone");
  }

  const parsed = parseDateOnly(dateOnly);

  if (!parsed) {
    return null;
  }

  return {
    start: zonedPartsToUtc(
      parsed.year,
      parsed.month,
      parsed.day,
      0,
      0,
      timeZone,
    ),
    end: zonedPartsToUtc(
      parsed.year,
      parsed.month,
      parsed.day + 1,
      0,
      0,
      timeZone,
    ),
  };
}

/**
 * Converts a clinic-local date and `HH:mm` time to a UTC instant.
 *
 * Returns null when the input is malformed or when the requested wall clock
 * does not exist in the clinic timezone (the DST spring-forward gap). Times are
 * never silently shifted; ambiguous fall-back times resolve to the first
 * occurrence.
 */
export function getClinicLocalInstant(
  dateOnly: string,
  timeOnly: string,
  timeZone: string,
): Date | null {
  if (!isValidTimeZone(timeZone)) {
    throw new RangeError("invalid_time_zone");
  }

  const date = parseDateOnly(dateOnly);
  const time = TIME_ONLY_PATTERN.exec(timeOnly);

  if (!date || !time) {
    return null;
  }

  const hour = Number(time[1]);
  const minute = Number(time[2]);
  const instant = zonedPartsToUtc(
    date.year,
    date.month,
    date.day,
    hour,
    minute,
    timeZone,
  );
  const roundTrip = getZonedDateTimeParts(instant, timeZone);

  if (
    roundTrip.year !== date.year ||
    roundTrip.month !== date.month ||
    roundTrip.day !== date.day ||
    roundTrip.hour !== hour ||
    roundTrip.minute !== minute
  ) {
    return null;
  }

  return instant;
}

/** The clinic-local calendar date of an instant, as `YYYY-MM-DD`. */
export function getClinicDateOnly(
  date: Date,
  timeZone: string,
): string {
  const parts = getZonedDateTimeParts(date, timeZone);

  return formatDateOnly(parts.year, parts.month, parts.day);
}

export function todayDateOnlyInTimeZone(
  timeZone: string,
  now: Date = new Date(),
): string {
  return getClinicDateOnly(now, timeZone);
}

/** Shifts a calendar date without ever touching the server timezone. */
export function addDaysToDateOnly(dateOnly: string, days: number): string {
  const parsed = parseDateOnly(dateOnly);

  if (!parsed) {
    return dateOnly;
  }

  const shifted = new Date(
    Date.UTC(parsed.year, parsed.month - 1, parsed.day + days),
  );

  return formatDateOnly(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate(),
  );
}

/**
 * Returns the exact UTC boundaries of the current clinic-local day.
 * Invalid timezones throw, so callers must validate the setting first.
 */
export function getClinicDayBounds(
  now: Date,
  timeZone: string,
): ClinicDayBounds {
  const parts = getZonedDateTimeParts(now, timeZone);
  const bounds = getClinicDayBoundsForDate(
    formatDateOnly(parts.year, parts.month, parts.day),
    timeZone,
  );

  if (!bounds) {
    throw new RangeError("invalid_date");
  }

  return bounds;
}
