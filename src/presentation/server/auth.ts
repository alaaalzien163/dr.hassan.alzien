import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { VerifyDentistAccessUseCase } from "@/application/use-cases/auth/verify-dentist-access.use-case";
import type { DentistProfile } from "@/domain/entities/dentist-profile";
import { SupabaseAuthRepository } from "@/infrastructure/auth/supabase-auth-repository";
import { SupabaseDentistProfileRepository } from "@/infrastructure/auth/supabase-dentist-profile-repository";
import { readDentistBinding } from "@/infrastructure/config/dentist-binding";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";

/**
 * Data access layer for the authenticated dentist.
 *
 * Memoized per request so layouts and pages do not repeat Supabase calls while
 * still re-reading the session on every request.
 */
export const getCurrentDentist = cache(
  async (): Promise<DentistProfile | null> => {
    if (!readSupabaseEnv()) {
      return null;
    }

    const client = await createSupabaseServerClient();
    const user = await new SupabaseAuthRepository(client).getCurrentUser();

    if (!user) {
      return null;
    }

    const profiles = new SupabaseDentistProfileRepository(
      client,
      readDentistBinding(),
    );
    const result = await new VerifyDentistAccessUseCase(profiles).execute(
      user.id,
    );

    return result.ok ? result.value : null;
  },
);

/**
 * Final authorization check close to the data. The proxy performs the same
 * check optimistically, but this is the one that protects rendered content.
 */
export async function requireDentist(locale: string): Promise<DentistProfile> {
  // Force request-time rendering. Without this, a build performed before the
  // Supabase environment is available can bake the unauthenticated redirect
  // into the static output.
  await connection();

  const dentist = await getCurrentDentist();

  if (!dentist) {
    redirect(`/${locale}/login`);
  }

  return dentist;
}
