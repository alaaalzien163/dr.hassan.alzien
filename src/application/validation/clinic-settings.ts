import { z } from "zod";

import type { ClinicLanguage } from "@/domain/entities/clinic-settings";
import {
  isClinicLanguage,
  isValidCountryCode,
  isValidCurrencyCode,
  isValidTimeZone,
  normalizeCountryCode,
  normalizeCurrencyCode,
} from "@/domain/policies/clinic-settings";
import {
  isChronologicalRange,
  isValidTime,
} from "@/domain/policies/working-hours";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+0-9()\-\s]{5,30}$/;

export type ClinicSettingsField =
  | "clinicNameAr"
  | "clinicNameEn"
  | "phone"
  | "email"
  | "addressAr"
  | "addressEn"
  | "countryCode"
  | "currencyCode"
  | "timeZone"
  | "invoicePrefix";

export type WorkingHoursField = "weekday" | "opensAt" | "closesAt";

export type SettingsFieldError =
  | "required"
  | "invalid_email"
  | "invalid_phone"
  | "too_long"
  | "invalid_country"
  | "invalid_currency"
  | "invalid_timezone"
  | "invalid_time"
  | "invalid_range"
  | "weekday";

const requiredText = (max: number) =>
  z.string().trim().min(1, "required").max(max, "too_long");

const optionalText = (max: number) =>
  z.string().trim().max(max, "too_long");

export const generalSettingsSchema = z.object({
  clinicNameAr: requiredText(120),
  clinicNameEn: requiredText(120),
  phone: optionalText(30).refine(
    (value) => value === "" || PHONE_PATTERN.test(value),
    "invalid_phone",
  ),
  email: optionalText(254).refine(
    (value) => value === "" || EMAIL_PATTERN.test(value),
    "invalid_email",
  ),
  addressAr: optionalText(300),
  addressEn: optionalText(300),
});

export type GeneralSettingsInput = z.infer<typeof generalSettingsSchema>;

export const regionalSettingsSchema = z.object({
  countryCode: z
    .string()
    .trim()
    .transform(normalizeCountryCode)
    .refine(
      (value) => value === "" || isValidCountryCode(value),
      "invalid_country",
    ),
  currencyCode: z
    .string()
    .trim()
    .transform(normalizeCurrencyCode)
    .refine(
      (value) => value === "" || isValidCurrencyCode(value),
      "invalid_currency",
    ),
  timeZone: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || isValidTimeZone(value),
      "invalid_timezone",
    ),
});

export type RegionalSettingsInput = z.infer<typeof regionalSettingsSchema>;

export const invoiceSettingsSchema = z.object({
  invoicePrefix: optionalText(24),
});

export type InvoiceSettingsInput = z.infer<typeof invoiceSettingsSchema>;

export const defaultLanguageSchema = z
  .string()
  .refine(isClinicLanguage, "required")
  .transform((value) => value as ClinicLanguage);

export const workingHoursSchema = z
  .object({
    weekday: z.number().int().min(0, "weekday").max(6, "weekday"),
    opensAt: z.string().refine(isValidTime, "invalid_time"),
    closesAt: z.string().refine(isValidTime, "invalid_time"),
  })
  .refine(
    (value) => isChronologicalRange(value.opensAt, value.closesAt),
    { message: "invalid_range", path: ["closesAt"] },
  );

export type WorkingHoursFormInput = z.infer<typeof workingHoursSchema>;

export const workingHoursIdSchema = z.uuid();

const GENERAL_FIELDS: readonly ClinicSettingsField[] = [
  "clinicNameAr",
  "clinicNameEn",
  "phone",
  "email",
  "addressAr",
  "addressEn",
];

const REGIONAL_FIELDS: readonly ClinicSettingsField[] = [
  "countryCode",
  "currencyCode",
  "timeZone",
];

const INVOICE_FIELDS: readonly ClinicSettingsField[] = ["invoicePrefix"];

const WORKING_HOURS_FIELDS: readonly WorkingHoursField[] = [
  "weekday",
  "opensAt",
  "closesAt",
];

function mapIssues<Field extends string>(
  issues: readonly { path: PropertyKey[]; message: string }[],
  allowed: readonly Field[],
): Partial<Record<Field, SettingsFieldError>> {
  const fieldErrors: Partial<Record<Field, SettingsFieldError>> = {};

  for (const issue of issues) {
    const field = issue.path[0];

    if (
      typeof field !== "string" ||
      !(allowed as readonly string[]).includes(field)
    ) {
      continue;
    }

    const typedField = field as Field;
    fieldErrors[typedField] ??= issue.message as SettingsFieldError;
  }

  return fieldErrors;
}

export function mapGeneralFieldErrors(
  error: z.ZodError,
): Partial<Record<ClinicSettingsField, SettingsFieldError>> {
  return mapIssues(error.issues, GENERAL_FIELDS);
}

export function mapRegionalFieldErrors(
  error: z.ZodError,
): Partial<Record<ClinicSettingsField, SettingsFieldError>> {
  return mapIssues(error.issues, REGIONAL_FIELDS);
}

export function mapInvoiceFieldErrors(
  error: z.ZodError,
): Partial<Record<ClinicSettingsField, SettingsFieldError>> {
  return mapIssues(error.issues, INVOICE_FIELDS);
}

export function mapWorkingHoursFieldErrors(
  error: z.ZodError,
): Partial<Record<WorkingHoursField, SettingsFieldError>> {
  return mapIssues(error.issues, WORKING_HOURS_FIELDS);
}
