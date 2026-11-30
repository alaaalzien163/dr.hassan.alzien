import { z } from "zod";

import type { PatientStatus } from "@/domain/entities/patient";
import {
  isFutureDateOnly,
  isPatientGender,
  isValidDateOnly,
  isValidPhone,
  normalizePatientName,
  normalizePhoneNumber,
  sanitizePatientSearch,
} from "@/domain/policies/patient";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PATIENT_PAGE_SIZE = 10;
export const PATIENT_MAX_PAGE = 10_000;

export type PatientField =
  | "fullName"
  | "phone"
  | "email"
  | "dateOfBirth"
  | "gender"
  | "address"
  | "notes";

export type PatientFieldError =
  | "required"
  | "too_long"
  | "invalid_phone"
  | "invalid_email"
  | "invalid_date"
  | "future_date"
  | "invalid_gender";

const requiredName = z
  .string()
  .trim()
  .min(1, "required")
  .max(120, "too_long")
  .transform(normalizePatientName);

const requiredPhone = z
  .string()
  .trim()
  .min(1, "required")
  .max(30, "too_long")
  .refine(isValidPhone, "invalid_phone")
  .transform(normalizePhoneNumber);

const optionalEmail = z
  .string()
  .trim()
  .max(254, "too_long")
  .transform((value) => value.toLocaleLowerCase("en"))
  .refine((value) => value === "" || EMAIL_PATTERN.test(value), "invalid_email");

const optionalDate = z
  .string()
  .trim()
  .refine((value) => value === "" || isValidDateOnly(value), "invalid_date")
  .refine((value) => value === "" || !isFutureDateOnly(value), "future_date");

const optionalGender = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || isPatientGender(value),
    "invalid_gender",
  );

const optionalAddress = z.string().trim().max(300, "too_long");
const optionalNotes = z.string().trim().max(2000, "too_long");

export const patientFormSchema = z.object({
  fullName: requiredName,
  phone: requiredPhone,
  email: optionalEmail,
  dateOfBirth: optionalDate,
  gender: optionalGender,
  address: optionalAddress,
  notes: optionalNotes,
});

export type PatientFormValues = z.input<typeof patientFormSchema>;
export type PatientFormData = z.output<typeof patientFormSchema>;

export const patientIdSchema = z.uuid();

const PATIENT_FIELDS: readonly PatientField[] = [
  "fullName",
  "phone",
  "email",
  "dateOfBirth",
  "gender",
  "address",
  "notes",
];

export function mapPatientFieldErrors(
  error: z.ZodError,
): Partial<Record<PatientField, PatientFieldError>> {
  const fieldErrors: Partial<Record<PatientField, PatientFieldError>> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (
      typeof field !== "string" ||
      !(PATIENT_FIELDS as readonly string[]).includes(field)
    ) {
      continue;
    }

    const typedField = field as PatientField;
    fieldErrors[typedField] ??= issue.message as PatientFieldError;
  }

  return fieldErrors;
}

export interface PatientListParams {
  readonly search: string | null;
  readonly status: PatientStatus;
  readonly page: number;
  readonly pageSize: number;
}

function firstString(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }

  return null;
}

export function parsePatientListParams(
  input: Record<string, unknown>,
): PatientListParams {
  const rawStatus = firstString(input.status);
  const status: PatientStatus =
    rawStatus === "archived" ? "archived" : "active";

  const rawPage = Number.parseInt(firstString(input.page) ?? "1", 10);
  const page = Number.isFinite(rawPage)
    ? Math.min(Math.max(rawPage, 1), PATIENT_MAX_PAGE)
    : 1;

  const rawSearch = firstString(input.q) ?? "";
  const search = sanitizePatientSearch(rawSearch);

  return {
    search: search.length > 0 ? search : null,
    status,
    page,
    pageSize: PATIENT_PAGE_SIZE,
  };
}
