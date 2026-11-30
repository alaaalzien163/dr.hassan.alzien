import type { DentistProfile } from "@/domain/entities/dentist-profile";
import type { AuthErrorCode } from "@/domain/errors/auth-error";
import type { DentistProfileRepository } from "@/domain/repositories/dentist-profile-repository";

import { err, ok, type Result } from "../../result";

/**
 * Verifies that the authenticated user is the active, authorized dentist.
 *
 * The user id always comes from a server-verified Supabase session, never from
 * a form field or a client header.
 */
export class VerifyDentistAccessUseCase {
  constructor(private readonly profiles: DentistProfileRepository) {}

  async execute(
    userId: string,
  ): Promise<Result<DentistProfile, AuthErrorCode>> {
    try {
      const profile = await this.profiles.findByUserId(userId);

      if (!profile) {
        return err("unexpected");
      }

      if (!profile.isAuthorized) {
        return err("not_authorized");
      }

      if (!profile.isActive) {
        return err("account_inactive");
      }

      return ok(profile);
    } catch {
      return err("unexpected");
    }
  }
}
