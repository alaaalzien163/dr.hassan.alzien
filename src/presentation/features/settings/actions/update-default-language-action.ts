"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { UpdateDefaultLanguageUseCase } from "@/application/use-cases/settings/update-default-language.use-case";
import type { ClinicLanguage } from "@/domain/entities/clinic-settings";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import {
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
  switchLocaleInPath,
} from "@/i18n/config";
import { createClinicSettingsServices } from "@/presentation/server/clinic-settings";

import {
  readFormString,
  resolveSettingsActionLocale,
} from "./action-context";
import { toSettingsErrorCode } from "./error-mapping";
import type { SettingsActionState } from "./settings-action-types";

export async function updateDefaultLanguageAction(
  _previousState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const locale = await resolveSettingsActionLocale(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  const pathValue = readFormString(formData, "path");
  const pathname =
    pathValue.startsWith("/") && !pathValue.startsWith("//")
      ? pathValue
      : `/${locale}/settings`;

  let language: ClinicLanguage;

  try {
    const services = await createClinicSettingsServices();
    const result = await new UpdateDefaultLanguageUseCase(
      services.settings,
    ).execute(readFormString(formData, "defaultLanguage"));

    if (!result.ok) {
      if (result.error.type === "validation") {
        return { status: "error", errorCode: "validation" };
      }

      return {
        status: "error",
        errorCode: toSettingsErrorCode(result.error.code),
      };
    }

    language = result.value;
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  const cookieStore = await cookies();

  cookieStore.set({
    name: LOCALE_COOKIE_NAME,
    value: language,
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });

  revalidatePath(`/${locale}/settings`);
  redirect(switchLocaleInPath(pathname, language));
}
