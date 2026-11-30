"use server";

import { headers } from "next/headers";

import { RequestPasswordResetUseCase } from "@/application/use-cases/auth/request-password-reset.use-case";
import { SupabaseAuthRepository } from "@/infrastructure/auth/supabase-auth-repository";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { defaultLocale, isLocale } from "@/i18n/config";

import type { RequestPasswordResetActionState } from "./password-types";

export async function requestPasswordResetAction(
  _previousState: RequestPasswordResetActionState,
  formData: FormData,
): Promise<RequestPasswordResetActionState> {
  const localeValue = formData.get("locale");
  const locale = isLocale(localeValue) ? localeValue : defaultLocale;
  const emailValue = formData.get("email");

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  const origin = await resolveOrigin();

  if (!origin) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const client = await createSupabaseServerClient();
    const useCase = new RequestPasswordResetUseCase(
      new SupabaseAuthRepository(client),
    );
    const callbackUrl = new URL("/auth/callback", origin);
    callbackUrl.searchParams.set("locale", locale);
    callbackUrl.searchParams.set("next", `/${locale}/reset-password`);

    const result = await useCase.execute({
      email: typeof emailValue === "string" ? emailValue : "",
      redirectTo: callbackUrl.toString(),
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

  // Always the same outcome: never reveal whether the email exists.
  return { status: "sent" };
}

async function resolveOrigin(): Promise<string | null> {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (configured) {
    return configured.replace(/\/$/, "");
  }

  const headerStore = await headers();
  const origin = headerStore.get("origin");

  if (origin) {
    return origin.replace(/\/$/, "");
  }

  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const protocol = headerStore.get("x-forwarded-proto") ?? "http";

  return host ? `${protocol}://${host}` : null;
}
