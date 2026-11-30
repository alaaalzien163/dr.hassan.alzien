import type { AuthenticatedUser } from "./authenticated-user";

/**
 * The single authorized clinic user.
 *
 * `isAuthorized` answers "is this account allowed to use this clinic system?"
 * while `isActive` answers "is the account currently enabled?". They are kept
 * separate so the presentation layer can show an accurate message instead of a
 * generic failure.
 */
export interface DentistProfile extends AuthenticatedUser {
  readonly isAuthorized: boolean;
  readonly isActive: boolean;
}
