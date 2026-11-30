import "server-only";

import type { ServiceFormValues } from "@/application/validation/service";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { requireDentist } from "@/presentation/server/auth";

/** Every service action re-checks the session before touching the database. */
export async function resolveServiceActionLocale(
  formData: FormData,
): Promise<Locale> {
  return resolveServiceLocale(formData.get("locale"));
}

export async function resolveServiceLocale(value: unknown): Promise<Locale> {
  const locale = isLocale(value) ? value : defaultLocale;

  await requireDentist(locale);

  return locale;
}

export function readFormString(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

/** Reads only the editable form fields; ids are never trusted from the browser. */
export function readServiceFormValues(formData: FormData): ServiceFormValues {
  return {
    nameAr: readFormString(formData, "nameAr"),
    nameEn: readFormString(formData, "nameEn"),
    descriptionAr: readFormString(formData, "descriptionAr"),
    descriptionEn: readFormString(formData, "descriptionEn"),
    defaultPrice: readFormString(formData, "defaultPrice"),
    isActive: readFormString(formData, "isActive"),
  };
}
