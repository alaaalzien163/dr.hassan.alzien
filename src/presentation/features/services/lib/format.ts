import type { Service } from "@/domain/entities/service";
import { servicePriceToMajorUnits } from "@/domain/policies/service";
import { isSupportedCurrency } from "@/domain/policies/dashboard";
import type { Locale } from "@/i18n/config";

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

function getDateFormatter(
  locale: Locale,
  timeZone: string,
): Intl.DateTimeFormat {
  const key = `${locale}:${timeZone}`;
  let formatter = dateFormatters.get(key);

  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      timeZone,
      dateStyle: "medium",
    });
    dateFormatters.set(key, formatter);
  }

  return formatter;
}

/** The catalog name in the active locale, falling back to the other language. */
export function localizedServiceName(
  service: Pick<Service, "nameAr" | "nameEn">,
  locale: Locale,
): string {
  const preferred = locale === "ar" ? service.nameAr : service.nameEn;

  return preferred.trim() || (locale === "ar" ? service.nameEn : service.nameAr);
}

/**
 * Money is only formatted when the clinic configured a currency Intl knows.
 * Without one the UI shows a placeholder instead of inventing a symbol.
 */
export function formatServicePrice(
  minorUnits: number,
  currencyCode: string | null,
  locale: Locale,
): string | null {
  if (!currencyCode || !isSupportedCurrency(currencyCode)) {
    return null;
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode.trim().toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(servicePriceToMajorUnits(minorUnits));
  } catch {
    return null;
  }
}

export function formatServiceDate(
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

  return getDateFormatter(locale, timeZone).format(date);
}

export function formatServiceCount(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(
    value,
  );
}
