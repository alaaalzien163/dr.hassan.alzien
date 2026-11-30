import type { DentistProfile } from "../entities/dentist-profile";

export interface DentistProfileRepository {
  /**
   * Returns the profile for the given authenticated user id.
   *
   * Implementations MUST resolve the session on the server and MUST return
   * `null` when the verified session does not match `userId`. Callers never
   * pass a client-provided user id.
   */
  findByUserId(userId: string): Promise<DentistProfile | null>;
}
