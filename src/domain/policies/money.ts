/**
 * Money and quantity primitives for billing.
 *
 * Money is kept as an integer count of minor units (12550 = 125.50) and only
 * converted at the storage edge (decimal strings) and the display edge
 * (`Intl.NumberFormat`). No financial arithmetic ever runs on a float.
 */

export const MONEY_DECIMALS = 2;
export const MONEY_SCALE = 100;

/** `numeric(12,2)` maximum: 9,999,999,999.99. */
export const MONEY_MAX_MINOR = 999_999_999_999;

/** `numeric(14,2)` `line_total` maximum, which is wider than invoice totals. */
export const LINE_TOTAL_MAX_MINOR = 99_999_999_999_999;

/** `numeric(10,2)` maximum: 99,999,999.99, stored as hundredths. */
export const QUANTITY_MAX_HUNDREDTHS = 9_999_999_999;

const ARABIC_INDIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;

export type MoneyInputError =
  | "required"
  | "invalid_amount"
  | "amount_too_large";

export type QuantityInputError =
  | "required"
  | "invalid_quantity"
  | "quantity_too_large";

export type DecimalParseResult<TError extends string> =
  | { readonly ok: true; readonly minor: number }
  | { readonly ok: false; readonly error: TError };

/** Converts Arabic-Indic digits so a localized keyboard still works. */
export function normalizeDecimalDigits(value: string): string {
  return value.replace(ARABIC_INDIC_DIGITS, (digit) => {
    const code = digit.charCodeAt(0);

    if (code >= 0x0660 && code <= 0x0669) {
      return String(code - 0x0660);
    }

    return String(code - 0x06f0);
  });
}

function parseDecimal(
  input: string,
  options: {
    readonly scale: number;
    readonly maxScaled: number;
    readonly allowZero: boolean;
  },
): DecimalParseResult<"required" | "invalid_amount" | "amount_too_large"> {
  const normalized = normalizeDecimalDigits(input).replace(/\s+/g, "");

  if (normalized === "") {
    return { ok: false, error: "required" };
  }

  const match = /^(\d+)(?:\.(\d{0,2}))?$/.exec(normalized);

  if (!match) {
    return { ok: false, error: "invalid_amount" };
  }

  const fraction = (match[2] ?? "").padEnd(options.scale, "0");

  if (fraction.length !== options.scale) {
    return { ok: false, error: "invalid_amount" };
  }

  const whole = match[1].replace(/^0+(?=\d)/, "");
  const digits = `${whole}${fraction}`;

  // More digits than the target numeric type can hold. Checked on the string so
  // no oversized number is ever created.
  if (digits.length > String(options.maxScaled).length) {
    return { ok: false, error: "amount_too_large" };
  }

  const minor = Number(digits);

  if (!Number.isSafeInteger(minor) || minor > options.maxScaled) {
    return { ok: false, error: "amount_too_large" };
  }

  if (!options.allowZero && minor === 0) {
    return { ok: false, error: "invalid_amount" };
  }

  return { ok: true, minor };
}

/** Parses a user-entered amount (for example `"1,250.00"` is rejected). */
export function parseMoneyInput(
  input: string,
  options: { readonly maxMinor?: number; readonly allowZero?: boolean } = {},
): DecimalParseResult<MoneyInputError> {
  const parsed = parseDecimal(input, {
    scale: MONEY_DECIMALS,
    maxScaled: options.maxMinor ?? MONEY_MAX_MINOR,
    allowZero: options.allowZero ?? true,
  });

  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.error === "amount_too_large" ? "amount_too_large" : parsed.error,
    };
  }

  return parsed;
}

/** Parses a positive quantity with at most two decimals into hundredths. */
export function parseQuantityInput(
  input: string,
): DecimalParseResult<QuantityInputError> {
  const parsed = parseDecimal(input, {
    scale: MONEY_DECIMALS,
    maxScaled: QUANTITY_MAX_HUNDREDTHS,
    allowZero: false,
  });

  if (!parsed.ok) {
    if (parsed.error === "amount_too_large") {
      return { ok: false, error: "quantity_too_large" };
    }

    return {
      ok: false,
      error: parsed.error === "required" ? "required" : "invalid_quantity",
    };
  }

  return parsed;
}

/** Renders minor units back into the `125.50` form used by inputs and RPCs. */
export function formatMoneyInput(minor: number): string {
  const safe = Number.isFinite(minor) ? Math.max(0, Math.trunc(minor)) : 0;

  return `${Math.floor(safe / MONEY_SCALE)}.${String(safe % MONEY_SCALE).padStart(2, "0")}`;
}

export function formatQuantityInput(hundredths: number): string {
  const safe = Number.isFinite(hundredths)
    ? Math.max(0, Math.trunc(hundredths))
    : 0;

  return `${Math.floor(safe / MONEY_SCALE)}.${String(safe % MONEY_SCALE).padStart(2, "0")}`;
}

/**
 * Reads a `numeric` column returned by PostgREST (a number) or by a mocked
 * client (a decimal string) without performing arithmetic on it.
 *
 * Returns `null` when the value cannot be represented exactly, so mappers fail
 * loudly instead of inventing an amount.
 */
export function parseDbMoney(
  value: number | string | null | undefined,
  maxMinor: number = MONEY_MAX_MINOR,
): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const text =
    typeof value === "number"
      ? Number.isFinite(value)
        ? value.toFixed(MONEY_DECIMALS)
        : ""
      : value.trim();

  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) {
    return null;
  }

  const parsed = parseMoneyInput(text, { maxMinor, allowZero: true });

  return parsed.ok ? parsed.minor : null;
}

/** Reads a `numeric(10,2)` quantity column as hundredths. */
export function parseDbQuantity(
  value: number | string | null | undefined,
): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const text =
    typeof value === "number"
      ? Number.isFinite(value)
        ? value.toFixed(MONEY_DECIMALS)
        : ""
      : value.trim();

  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) {
    return null;
  }

  const parsed = parseDecimal(text, {
    scale: MONEY_DECIMALS,
    maxScaled: QUANTITY_MAX_HUNDREDTHS,
    allowZero: true,
  });

  return parsed.ok ? parsed.minor : null;
}

/**
 * Converts minor units to major units for `Intl.NumberFormat` only. This is a
 * presentation conversion, never a stored or recomputed financial value.
 */
export function moneyToMajorUnits(minor: number): number {
  return Number.isFinite(minor) ? minor / MONEY_SCALE : 0;
}
