"use server";

import { redirect } from "next/navigation";

import { SignOutUseCase } from "@/application/use-cases/auth/sign-out.use-case";
import { SupabaseAuthRepository } from "@/infrastructure/auth/supabase-auth-repository";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { defaultLocale, isLocale } from "@/i18n/config";

export async function signOutAction(formData: FormData): Promise<void> {
  const localeValue = formData.get("locale");
  const locale = isLocale(localeValue) ? localeValue : defaultLocale;

  if (readSupabaseEnv()) {
    try {
      const client = await createSupabaseServerClient();
      await new SignOutUseCase(new SupabaseAuthRepository(client)).execute();
    } catch {
      // The redirect below still clears the UI. The proxy will re-evaluate
      // the session on the next request if the remote sign-out failed.
    }
  }

  redirect(`/${locale}/login`);
}
