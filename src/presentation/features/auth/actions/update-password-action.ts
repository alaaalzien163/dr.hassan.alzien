"use server";

import { redirect } from "next/navigation";

import { UpdatePasswordUseCase } from "@/application/use-cases/auth/update-password.use-case";
import { SupabaseAuthRepository } from "@/infrastructure/auth/supabase-auth-repository";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { defaultLocale, isLocale } from "@/i18n/config";

import type { UpdatePasswordActionState } from "./password-types";

export async function updatePasswordAction(
  _previousState: UpdatePasswordActionState,
  formData: FormData,
): Promise<UpdatePasswordActionState> {
  const localeValue = formData.get("locale");
  const locale = isLocale(localeValue) ? localeValue : defaultLocale;
  const passwordValue = formData.get("password");
  const confirmValue = formData.get("confirmPassword");

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const client = await createSupabaseServerClient();
    const useCase = new UpdatePasswordUseCase(
      new SupabaseAuthRepository(client),
    );
    const result = await useCase.execute({
      password: typeof passwordValue === "string" ? passwordValue : "",
      confirmPassword: typeof confirmValue === "string" ? confirmValue : "",
    });

    if (!result.ok) {
      if (result.error.type === "validation") {
        return {
          status: "error",
          errorCode: "validation",
          fieldErrors: result.error.fieldErrors,
        };
      }

      return { status: "error", errorCode: result.error.code };
    }
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  redirect(`/${locale}/dashboard`);
}
