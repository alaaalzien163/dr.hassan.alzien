import type { ServiceStatus } from "@/domain/entities/service";
import { SERVICE_STATUSES } from "@/domain/entities/service";

/**
 * Application-level limits. The verified table only enforces "not blank" for
 * the names and `>= 0` for the price, so these bounds are input conventions,
 * not database constraints.
 */
export const SERVICE_NAME_MAX_LENGTH = 120;
export const SERVICE_DESCRIPTION_MAX_LENGTH = 1000;

/**
 * `numeric(12,2)` allows ten integer digits and two decimals, so the largest
 * accepted value is 9,999,999,999.99 = 999,999,999,999 minor units.
 */
export const SERVICE_PRICE_MAX_MINOR = 999_999_999_999;
export const SERVICE_PRICE_DECIMALS = 2;

const ARABIC_INDIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;

export function isServiceStatus(value: unknown): value is ServiceStatus {
  return (
    typeof value === "string" &&
    (SERVICE_STATUSES as readonly string[]).includes(value)
  );
}

/** Collapses repeated whitespace and trims both ends. */
export function normalizeServiceText(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/** Descriptions keep intentional line breaks, so only the ends are trimmed. */
export function normalizeServiceDescription(value: string): string {
  return value.trim();
}

/** Strips characters that carry meaning inside a PostgREST `or` filter. */
export function sanitizeServiceSearch(value: string): string {
  return value
    .replace(/[%_,()"'\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Converts Arabic-Indic digits so a phone-style keyboard still works. */
export function normalizeServiceDigits(value: string): string {
  return value.replace(ARABIC_INDIC_DIGITS, (digit) => {
    const code = digit.charCodeAt(0);

    if (code >= 0x0660 && code <= 0x0669) {
      return String(code - 0x0660);
    }

    return String(code - 0x06f0);
  });
}

export type ServicePriceError =
  | "required"
  | "invalid_price"
  | "price_too_large";

export type ServicePriceParseResult =
  | { readonly ok: true; readonly minor: number }
  | { readonly ok: false; readonly error: ServicePriceError };

/**
 * Parses a decimal string into integer minor units without ever multiplying a
 * float. Accepts `120`, `120.5`, `120.50`, and Arabic-Indic digits. Rejects
 * negatives, more than two decimals, and values beyond `numeric(12,2)`.
 */
export function parseServicePrice(input: string): ServicePriceParseResult {
  const normalized = normalizeServiceDigits(input).replace(/\s+/g, "");

  if (normalized === "") {
    return { ok: false, error: "required" };
  }

  const match = /^(\d+)(?:\.(\d{0,2}))?$/.exec(normalized);

  if (!match) {
    return { ok: false, error: "invalid_price" };
  }

  const whole = match[1].replace(/^0+(?=\d)/, "");
  const fraction = (match[2] ?? "").padEnd(SERVICE_PRICE_DECIMALS, "0");
  const minorDigits = `${whole}${fraction}`;

  if (minorDigits.length > 12) {
    return { ok: false, error: "price_too_large" };
  }

  const minor = Number(minorDigits);

  if (!Number.isSafeInteger(minor) || minor > SERVICE_PRICE_MAX_MINOR) {
    return { ok: false, error: "price_too_large" };
  }

  return { ok: true, minor };
}

/** Renders minor units back into the `120.50` shape used by form inputs. */
export function formatServicePriceInput(minor: number): string {
  const safe = Number.isFinite(minor) ? Math.max(0, Math.trunc(minor)) : 0;
  const whole = Math.floor(safe / 100);
  const fraction = safe % 100;

  return `${whole}.${String(fraction).padStart(2, "0")}`;
}

/**
 * Converts minor units to the major-unit number `Intl.NumberFormat` needs.
 * Display only: no financial arithmetic is performed anywhere in this module.
 */
export function servicePriceToMajorUnits(minor: number): number {
  return Number.isFinite(minor) ? minor / 100 : 0;
}
