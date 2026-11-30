import type { AuthenticatedUser } from "../entities/authenticated-user";

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface AuthRepository {
  signInWithPassword(credentials: SignInCredentials): Promise<AuthenticatedUser>;
  signOut(): Promise<void>;
  getCurrentUser(): Promise<AuthenticatedUser | null>;
  /** Sends the recovery email. Must not reveal whether the account exists. */
  requestPasswordReset(email: string, redirectTo: string): Promise<void>;
  /** Requires an active recovery (or normal) session. */
  updatePassword(password: string): Promise<void>;
}
