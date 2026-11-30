"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
  switchLocaleInPath,
} from "@/i18n/config";

export async function setLocaleAction(formData: FormData): Promise<void> {
  const localeValue = formData.get("locale");
  const pathValue = formData.get("path");
  const locale = isLocale(localeValue) ? localeValue : defaultLocale;
  const pathname =
    typeof pathValue === "string" &&
    pathValue.startsWith("/") &&
    !pathValue.startsWith("//")
      ? pathValue
      : `/${locale}`;

  const cookieStore = await cookies();

  cookieStore.set({
    name: LOCALE_COOKIE_NAME,
    value: locale,
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });

  redirect(switchLocaleInPath(pathname, locale));
}
