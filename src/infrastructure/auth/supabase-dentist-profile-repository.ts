import type { SupabaseClient } from "@supabase/supabase-js";

import type { DentistProfile } from "@/domain/entities/dentist-profile";
import {
  resolveDentistAccess,
  type DentistBinding,
} from "@/domain/policies/dentist-access";
import type { DentistProfileRepository } from "@/domain/repositories/dentist-profile-repository";

import { toAuthenticatedUser } from "./supabase-user-mapper";

/**
 * Profile verification backed by the Supabase Auth session.
 *
 * The schema has not been approved yet, so the profile is derived from trusted
 * `app_metadata` (writable only with the service role) instead of guessing a
 * `profiles` table. Once the real table is inspected and approved, this class
 * is the only file that needs to change.
 */
export class SupabaseDentistProfileRepository
  implements DentistProfileRepository
{
  constructor(
    private readonly client: SupabaseClient,
    private readonly binding: DentistBinding = {},
  ) {}

  async findByUserId(userId: string): Promise<DentistProfile | null> {
    const { data, error } = await this.client.auth.getUser();

    if (error || !data.user) {
      return null;
    }

    // Never trust the id passed by a caller: it must match the verified session.
    if (data.user.id !== userId) {
      return null;
    }

    const user = data.user;
    const decision = resolveDentistAccess(
      {
        userId: user.id,
        email: user.email ?? "",
        appMetadata: (user.app_metadata ?? {}) as Record<string, unknown>,
      },
      this.binding,
    );

    return {
      ...toAuthenticatedUser(user),
      isAuthorized: decision.denial !== "unauthorized",
      isActive: decision.denial !== "inactive",
    };
  }
}
