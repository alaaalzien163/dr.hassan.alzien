"use server";

import { redirect } from "next/navigation";

import { SignInUseCase } from "@/application/use-cases/auth/sign-in.use-case";
import { VerifyDentistAccessUseCase } from "@/application/use-cases/auth/verify-dentist-access.use-case";
import { SupabaseAuthRepository } from "@/infrastructure/auth/supabase-auth-repository";
import { SupabaseDentistProfileRepository } from "@/infrastructure/auth/supabase-dentist-profile-repository";
import { readDentistBinding } from "@/infrastructure/config/dentist-binding";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { defaultLocale, isLocale } from "@/i18n/config";

import type { SignInActionState } from "./types";

export async function signInAction(
  _previousState: SignInActionState,
  formData: FormData,
): Promise<SignInActionState> {
  const localeValue = formData.get("locale");
  const locale = isLocale(localeValue) ? localeValue : defaultLocale;
  const emailValue = formData.get("email");
  const passwordValue = formData.get("password");

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const client = await createSupabaseServerClient();
    const authRepository = new SupabaseAuthRepository(client);
    const useCase = new SignInUseCase(authRepository);
    const result = await useCase.execute({
      email: typeof emailValue === "string" ? emailValue : "",
      password: typeof passwordValue === "string" ? passwordValue : "",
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

    // Credentials are valid, but only the active authorized dentist may enter.
    // The id comes from the verified session, never from the form.
    const profiles = new SupabaseDentistProfileRepository(
      client,
      readDentistBinding(),
    );
    const access = await new VerifyDentistAccessUseCase(profiles).execute(
      result.value.id,
    );

    if (!access.ok) {
      // Do not keep a valid session for an account that cannot use the clinic.
      await authRepository.signOut();

      return { status: "error", errorCode: access.error };
    }
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  redirect(`/${locale}/dashboard`);
}
