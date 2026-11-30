import type { PatientGender } from "@/domain/entities/patient";
import { isSupportedCurrencyCode } from "@/domain/policies/patient";
import type { Locale } from "@/i18n/config";

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

function getDateFormatter(
  locale: Locale,
  timeZone: string,
  withTime: boolean,
): Intl.DateTimeFormat {
  const key = `${locale}:${timeZone}:${withTime ? "datetime" : "date"}`;
  let formatter = dateFormatters.get(key);

  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      timeZone,
      dateStyle: "medium",
      ...(withTime ? { timeStyle: "short" as const } : {}),
    });
    dateFormatters.set(key, formatter);
  }

  return formatter;
}

/** Calendar dates (`YYYY-MM-DD`) are formatted in UTC so the day never shifts. */
export function formatCalendarDate(
  value: string | null,
  locale: Locale,
): string | null {
  if (!value) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) {
    return null;
  }

  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    dateStyle: "medium",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function formatTimestamp(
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

  return getDateFormatter(locale, timeZone, false).format(date);
}

export function formatDateTime(
  value: string,
  locale: Locale,
  timeZone: string,
): string | null {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return getDateFormatter(locale, timeZone, true).format(date);
}

export function formatTime(
  value: string,
  locale: Locale,
  timeZone: string,
): string | null {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatCount(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(
    value,
  );
}

/**
 * Amounts are only formatted when the invoice carries a currency code that
 * Intl recognizes. Otherwise the raw number is shown with no invented symbol.
 */
export function formatPatientAmount(
  value: number,
  currencyCode: string | null,
  locale: Locale,
): string {
  if (currencyCode && isSupportedCurrencyCode(currencyCode)) {
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currencyCode,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value);
    } catch {
      // Fall through to the plain number.
    }
  }

  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function genderTranslationKey(
  gender: PatientGender | null,
): PatientGender | "unknown" {
  return gender ?? "unknown";
}

export function patientInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");
}
