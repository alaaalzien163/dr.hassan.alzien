"use server";

import { revalidatePath } from "next/cache";

import { DeleteWorkingHourUseCase } from "@/application/use-cases/settings/delete-working-hour.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createClinicSettingsServices } from "@/presentation/server/clinic-settings";

import {
  readFormString,
  resolveSettingsActionLocale,
} from "./action-context";
import { toSettingsErrorCode } from "./error-mapping";
import type { SettingsActionState } from "./settings-action-types";

export async function deleteWorkingHourAction(
  _previousState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const locale = await resolveSettingsActionLocale(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const services = await createClinicSettingsServices();
    const result = await new DeleteWorkingHourUseCase(
      services.workingHours,
    ).execute(readFormString(formData, "id"));

    if (!result.ok) {
      return {
        status: "error",
        errorCode: toSettingsErrorCode(result.error),
      };
    }

    revalidatePath(`/${locale}/settings`);

    return { status: "saved" };
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }
}
