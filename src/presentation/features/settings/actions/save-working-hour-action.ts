"use server";

import { revalidatePath } from "next/cache";

import { SaveWorkingHoursUseCase } from "@/application/use-cases/settings/save-working-hours.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createClinicSettingsServices } from "@/presentation/server/clinic-settings";

import {
  readFormString,
  resolveSettingsActionLocale,
} from "./action-context";
import { toSettingsErrorCode } from "./error-mapping";
import type { SettingsActionState } from "./settings-action-types";

export async function saveWorkingHourAction(
  _previousState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const locale = await resolveSettingsActionLocale(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  const id = readFormString(formData, "id");
  const weekdayValue = Number(readFormString(formData, "weekday"));

  try {
    const services = await createClinicSettingsServices();
    const result = await new SaveWorkingHoursUseCase(
      services.workingHours,
    ).execute({
      id: id || undefined,
      weekday: weekdayValue,
      opensAt: readFormString(formData, "opensAt"),
      closesAt: readFormString(formData, "closesAt"),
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
