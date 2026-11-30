"use server";

import { revalidatePath } from "next/cache";

import { UpdateClinicSettingsUseCase } from "@/application/use-cases/settings/update-clinic-settings.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createClinicSettingsServices } from "@/presentation/server/clinic-settings";

import {
  readFormString,
  resolveSettingsActionLocale,
} from "./action-context";
import { toSettingsErrorCode } from "./error-mapping";
import type { SettingsActionState } from "./settings-action-types";

export async function updateRegionalSettingsAction(
  _previousState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const locale = await resolveSettingsActionLocale(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const services = await createClinicSettingsServices();
    const result = await new UpdateClinicSettingsUseCase(
      services.settings,
    ).execute({
      section: "regional",
      values: {
        countryCode: readFormString(formData, "countryCode"),
        currencyCode: readFormString(formData, "currencyCode"),
        timeZone: readFormString(formData, "timeZone"),
      },
    });

    if (!result.ok) {
      if (result.error.type === "validation") {
        return {
          status: "error",
          errorCode: "validation",
          fieldErrors: result.error.fieldErrors,
        };
      }

      return {
        status: "error",
        errorCode: toSettingsErrorCode(result.error.code),
      };
    }

    revalidatePath(`/${locale}/settings`);

    return { status: "saved" };
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }
}
