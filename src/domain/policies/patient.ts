import type {
  PatientGender,
  PatientStatus,
} from "@/domain/entities/patient";

import { PATIENT_GENDERS } from "@/domain/entities/patient";

const PHONE_PATTERN = /^[+0-9()\-.\s]+$/;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PHOTO_PATH_PATTERN = /^patients\/[0-9a-f-]{36}\/[A-Za-z0-9._-]+$/i;

const ARABIC_DIACRITICS = /[\u064B-\u0652\u0670\u0640]/g;

export function isPatientGender(value: unknown): value is PatientGender {
  return (
    typeof value === "string" &&
    (PATIENT_GENDERS as readonly string[]).includes(value)
  );
}

/** Collapses repeated whitespace and trims both ends. */
export function normalizePatientName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/**
 * Keeps a leading `+` and removes formatting characters. Phone numbers stay
 * text: no country code is ever prepended and no numeric conversion happens.
 */
export function normalizePhoneNumber(value: string): string {
  const trimmed = value.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");

  return `${hasPlus ? "+" : ""}${digits}`;
}

export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function isValidPhone(value: string): boolean {
  const normalized = normalizePhoneNumber(value);
  const digits = phoneDigits(normalized);

  if (digits.length < 5 || digits.length > 15) {
    return false;
  }

  return PHONE_PATTERN.test(value.trim());
}

export function isValidDateOnly(value: string): boolean {
  if (!DATE_ONLY_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Returns the current calendar date in UTC as `YYYY-MM-DD`. */
export function todayDateOnly(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function isFutureDateOnly(
  value: string,
  today: string = todayDateOnly(),
): boolean {
  return value > today;
}

/**
 * Age in whole years. Both sides are treated as calendar dates so the result
 * never shifts because of the server timezone.
 */
export function calculateAge(
  dateOfBirth: string,
  now: Date = new Date(),
): number | null {
  if (!isValidDateOnly(dateOfBirth)) {
    return null;
  }

  const [year, month, day] = dateOfBirth.split("-").map(Number);
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  const currentDay = now.getUTCDate();

  let age = currentYear - year;

  if (currentMonth < month || (currentMonth === month && currentDay < day)) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}

export function patientStatus(archivedAt: string | null): PatientStatus {
  return archivedAt ? "archived" : "active";
}

/** Strips Arabic diacritics and tatweel so spelling variants compare equally. */
export function normalizeNameForComparison(value: string): string {
  return normalizePatientName(value)
    .replace(ARABIC_DIACRITICS, "")
    .toLocaleLowerCase("ar")
    .replace(/\s+/g, " ");
}

/**
 * Conservative similarity used only to enrich a duplicate warning that is
 * already triggered by a matching phone number.
 */
export function namesAreSimilar(left: string, right: string): boolean {
  const a = normalizeNameForComparison(left);
  const b = normalizeNameForComparison(right);

  if (!a || !b) {
    return false;
  }

  if (a === b || a.includes(b) || b.includes(a)) {
    return true;
  }

  const aTokens = new Set(a.split(" ").filter(Boolean));
  const bTokens = new Set(b.split(" ").filter(Boolean));
  let shared = 0;

  for (const token of aTokens) {
    if (bTokens.has(token)) {
      shared += 1;
    }
  }

  return shared > 0 && shared / Math.min(aTokens.size, bTokens.size) >= 0.6;
}

/**
 * Removes characters that carry meaning in PostgREST filter syntax. The term
 * is then used as a literal substring, never as a wildcard pattern.
 */
export function sanitizePatientSearch(value: string): string {
  return normalizePatientName(value.replace(/[%_,()"\\]/g, " "));
}

export function isValidPatientPhotoPath(value: string): boolean {
  return PHOTO_PATH_PATTERN.test(value);
}

/**
 * Currency validation for patient history amounts. Kept local so the patients
 * module does not depend on the dashboard policy.
 */
export function isSupportedCurrencyCode(value: string): boolean {
  if (!/^[A-Z]{3}$/.test(value)) {
    return false;
  }

  try {
    return Intl.supportedValuesOf("currency").includes(value);
  } catch {
    return false;
  }
}
