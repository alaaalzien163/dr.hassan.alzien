import "server-only";

import type { PatientFormValues } from "@/application/validation/patient";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { requireDentist } from "@/presentation/server/auth";

/** Every patient action re-checks the session before touching the database. */
export async function resolvePatientActionLocale(
  formData: FormData,
): Promise<Locale> {
  return resolvePatientLocale(formData.get("locale"));
}

export async function resolvePatientLocale(value: unknown): Promise<Locale> {
  const locale = isLocale(value) ? value : defaultLocale;

  await requireDentist(locale);

  return locale;
}

export function readFormString(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

/** Reads only the editable form fields; ids are never trusted from the browser. */
export function readPatientFormValues(formData: FormData): PatientFormValues {
  return {
    fullName: readFormString(formData, "fullName"),
    phone: readFormString(formData, "phone"),
    email: readFormString(formData, "email"),
    dateOfBirth: readFormString(formData, "dateOfBirth"),
    gender: readFormString(formData, "gender"),
    address: readFormString(formData, "address"),
    notes: readFormString(formData, "notes"),
  };
}
