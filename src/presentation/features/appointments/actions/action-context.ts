import "server-only";

import type { AppointmentFormValues } from "@/application/validation/appointment";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { requireDentist } from "@/presentation/server/auth";

/** Every appointment action re-checks the session before touching the database. */
export async function resolveAppointmentActionLocale(
  formData: FormData,
): Promise<Locale> {
  return resolveAppointmentLocale(formData.get("locale"));
}

export async function resolveAppointmentLocale(
  value: unknown,
): Promise<Locale> {
  const locale = isLocale(value) ? value : defaultLocale;

  await requireDentist(locale);

  return locale;
}

export function readFormString(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

/** Reads only the editable fields; appointment and patient ids are validated server-side. */
export function readAppointmentFormValues(
  formData: FormData,
): AppointmentFormValues {
  return {
    patientId: readFormString(formData, "patientId"),
    date: readFormString(formData, "date"),
    startTime: readFormString(formData, "startTime"),
    endTime: readFormString(formData, "endTime"),
    reason: readFormString(formData, "reason"),
    notes: readFormString(formData, "notes"),
  };
}
