import type { ClinicLanguage } from "../entities/clinic-settings";

const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;
const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

export function isClinicLanguage(value: unknown): value is ClinicLanguage {
  return value === "ar" || value === "en";
}

export function normalizeCountryCode(value: string): string {
  return value.trim().toUpperCase();
}

export function normalizeCurrencyCode(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidCountryCode(value: string): boolean {
  return COUNTRY_CODE_PATTERN.test(value);
}

export function isValidCurrencyCode(value: string): boolean {
  return CURRENCY_CODE_PATTERN.test(value);
}

/**
 * Validates an IANA timezone using the runtime's own Intl database. No
 * hardcoded timezone list and no extra dependency.
 */
export function isValidTimeZone(value: string): boolean {
  if (!value.trim()) {
    return false;
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
