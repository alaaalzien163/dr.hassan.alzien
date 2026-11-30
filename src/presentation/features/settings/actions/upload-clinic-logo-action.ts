"use server";

import { revalidatePath } from "next/cache";

import { UploadClinicLogoUseCase } from "@/application/use-cases/settings/upload-clinic-logo.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createClinicSettingsServices } from "@/presentation/server/clinic-settings";

import { resolveSettingsActionLocale } from "./action-context";
import { toSettingsErrorCode } from "./error-mapping";
import type { SettingsActionState } from "./settings-action-types";

export async function uploadClinicLogoAction(
  _previousState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const locale = await resolveSettingsActionLocale(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  const file = formData.get("logo");

  if (typeof File === "undefined" || !(file instanceof File)) {
    return { status: "error", errorCode: "logo_missing" };
  }

  try {
    const services = await createClinicSettingsServices();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await new UploadClinicLogoUseCase(
      services.settings,
      services.assets,
    ).execute({
      size: file.size,
      declaredType: file.type,
      bytes,
    });

    if (!result.ok) {
      if (result.error.type === "validation") {
        return { status: "error", errorCode: result.error.code };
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
