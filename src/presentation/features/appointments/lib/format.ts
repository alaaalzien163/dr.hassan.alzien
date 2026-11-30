import type { AppointmentStatus } from "@/domain/entities/appointment";
import type { Locale } from "@/i18n/config";

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(
  locale: Locale,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale}:${timeZone}:${JSON.stringify(options)}`;
  let formatter = formatterCache.get(key);

  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { timeZone, ...options });
    formatterCache.set(key, formatter);
  }

  return formatter;
}

function parseDateOnly(
  dateOnly: string,
): { year: number; month: number; day: number } | null {
  const [year, month, day] = dateOnly.split("-").map(Number);

  if (!year || !month || !day) {
    return null;
  }

  return { year, month, day };
}

function calendarDate(dateOnly: string): Date | null {
  const parsed = parseDateOnly(dateOnly);

  if (!parsed) {
    return null;
  }

  return new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
}

/** Calendar dates are formatted in UTC so the day never shifts. */
export function formatCalendarDate(
  dateOnly: string,
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
): string | null {
  const date = calendarDate(dateOnly);

  if (!date) {
    return null;
  }

  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(
    date,
  );
}

export function formatDateHeading(dateOnly: string, locale: Locale): string | null {
  return formatCalendarDate(dateOnly, locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatWeekdayShort(dateOnly: string, locale: Locale): string | null {
  return formatCalendarDate(dateOnly, locale, { weekday: "short" });
}

export function formatDayNumber(dateOnly: string, locale: Locale): string | null {
  return formatCalendarDate(dateOnly, locale, { day: "numeric" });
}

export function formatMonthShort(dateOnly: string, locale: Locale): string | null {
  return formatCalendarDate(dateOnly, locale, { month: "short" });
}

export function formatDateOnlyShort(dateOnly: string, locale: Locale): string | null {
  return formatCalendarDate(dateOnly, locale, { dateStyle: "medium" });
}

export function formatDateShort(
  value: string | null,
  locale: Locale,
  timeZone: string,
): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return getFormatter(locale, timeZone, { dateStyle: "medium" }).format(date);
}

export function formatTimeShort(
  value: string | null,
  locale: Locale,
  timeZone: string,
): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return getFormatter(locale, timeZone, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDateTimeShort(
  value: string | null,
  locale: Locale,
  timeZone: string,
): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return getFormatter(locale, timeZone, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatTimeRange(
  startAt: string,
  endAt: string,
  locale: Locale,
  timeZone: string,
): string {
  const start = formatTimeShort(startAt, locale, timeZone);
  const end = formatTimeShort(endAt, locale, timeZone);

  if (!start || !end) {
    return "—";
  }

  return `${start} – ${end}`;
}

/** Formats a bare `HH:mm` wall-clock value without any timezone conversion. */
export function formatClockTime(
  timeOnly: string,
  locale: Locale,
): string | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeOnly);

  if (!match) {
    return null;
  }

  const date = new Date(
    Date.UTC(2000, 0, 1, Number(match[1]), Number(match[2])),
  );

  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/** Minutes between two `HH:mm` form values, or null when malformed. */
export function minutesBetweenTimes(
  startTime: string,
  endTime: string,
): number | null {
  const pattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
  const start = pattern.exec(startTime);
  const end = pattern.exec(endTime);

  if (!start || !end) {
    return null;
  }

  const startMinutes = Number(start[1]) * 60 + Number(start[2]);
  const endMinutes = Number(end[1]) * 60 + Number(end[2]);
  const diff = endMinutes - startMinutes;

  return diff > 0 ? diff : null;
}

export function statusTranslationKey(status: AppointmentStatus): AppointmentStatus {
  return status;
}

const countFormatters = new Map<string, Intl.NumberFormat>();

/** Localized integer formatting for counters and pagination. */
export function formatCount(value: number, locale: Locale): string {
  let formatter = countFormatters.get(locale);

  if (!formatter) {
    formatter = new Intl.NumberFormat(locale);
    countFormatters.set(locale, formatter);
  }

  return formatter.format(value);
}
