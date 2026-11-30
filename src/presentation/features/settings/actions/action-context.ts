import "server-only";

import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { requireDentist } from "@/presentation/server/auth";

/** Every settings action re-checks the session before touching the database. */
export async function resolveSettingsActionLocale(
  formData: FormData,
): Promise<Locale> {
  const value = formData.get("locale");
  const locale = isLocale(value) ? value : defaultLocale;

  await requireDentist(locale);

  return locale;
}

export function readFormString(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}
