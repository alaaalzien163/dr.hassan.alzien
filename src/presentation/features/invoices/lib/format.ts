import type { Locale } from "@/i18n/config";
import { moneyToMajorUnits } from "@/domain/policies/money";

const dateFormatters = new Map<string, Intl.DateTimeFormat>();
const numberFormatters = new Map<string, Intl.NumberFormat>();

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
export function formatInvoiceDate(
  value: string | null,
  locale: Locale,
): string {
  if (!value) {
    return "—";
  }

  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) {
    return "—";
  }

  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    dateStyle: "medium",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function formatInvoiceDateTime(
  value: string | null,
  locale: Locale,
  timeZone: string,
): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return getDateFormatter(locale, timeZone, true).format(date);
}

function getMoneyFormatter(
  locale: Locale,
  currencyCode: string | null,
): Intl.NumberFormat {
  const key = `${locale}:${currencyCode ?? ""}`;
  let formatter = numberFormatters.get(key);

  if (!formatter) {
    if (currencyCode && /^[A-Z]{3}$/.test(currencyCode)) {
      try {
        formatter = new Intl.NumberFormat(locale, {
          style: "currency",
          currency: currencyCode,
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
      } catch {
        formatter = undefined;
      }
    }

    formatter ??= new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    numberFormatters.set(key, formatter);
  }

  return formatter;
}

/** Formats stored minor units; never recomputes a financial value. */
export function formatInvoiceMoney(
  minor: number,
  locale: Locale,
  currencyCode: string | null,
): string {
  return getMoneyFormatter(locale, currencyCode).format(
    moneyToMajorUnits(minor),
  );
}

export function formatInvoiceQuantity(
  hundredths: number,
  locale: Locale,
): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(moneyToMajorUnits(hundredths));
}

/** Localizes an integer count without currency. */
export function formatInvoiceCount(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale).format(value);
}
