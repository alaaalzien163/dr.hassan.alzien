import type { SupabaseClient } from "@supabase/supabase-js";

import type { AuthenticatedUser } from "@/domain/entities/authenticated-user";
import { AuthError } from "@/domain/errors/auth-error";
import type {
  AuthRepository,
  SignInCredentials,
} from "@/domain/repositories/auth-repository";

import { toAuthenticatedUser } from "./supabase-user-mapper";

export class SupabaseAuthRepository implements AuthRepository {
  constructor(private readonly client: SupabaseClient) {}

  async signInWithPassword(
    credentials: SignInCredentials,
  ): Promise<AuthenticatedUser> {
    const { data, error } = await this.client.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
    });

    if (error) {
      throw mapSupabaseAuthError(error);
    }

    if (!data.user) {
      throw new AuthError("unexpected");
    }

    return toAuthenticatedUser(data.user);
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();

    if (error) {
      throw new AuthError("unexpected", { cause: error });
    }
  }

  async getCurrentUser(): Promise<AuthenticatedUser | null> {
    const { data, error } = await this.client.auth.getUser();

    if (error || !data.user) {
      return null;
    }

    return toAuthenticatedUser(data.user);
  }

  async requestPasswordReset(
    email: string,
    redirectTo: string,
  ): Promise<void> {
    const { error } = await this.client.auth.resetPasswordForEmail(email, {
      redirectTo,
    });

    if (error) {
      throw mapSupabaseAuthError(error);
    }
  }

  async updatePassword(password: string): Promise<void> {
    const { data, error } = await this.client.auth.updateUser({ password });

    if (error) {
      throw mapPasswordUpdateError(error);
    }

    if (!data.user) {
      throw new AuthError("unexpected");
    }
  }
}

type SupabaseErrorLike = {
  code?: string;
  status?: number;
  message?: string;
};

function mapSupabaseAuthError(error: SupabaseErrorLike): AuthError {
  if (error.code === "invalid_credentials" || error.status === 400) {
    return new AuthError("invalid_credentials", { cause: error });
  }

  if (error.code === "email_not_confirmed") {
    return new AuthError("email_not_confirmed", { cause: error });
  }

  if (isRateLimited(error)) {
    return new AuthError("rate_limited", { cause: error });
  }

  return new AuthError("unexpected", { cause: error });
}

function mapPasswordUpdateError(error: SupabaseErrorLike): AuthError {
  if (error.code === "weak_password") {
    return new AuthError("weak_password", { cause: error });
  }

  if (error.code === "same_password") {
    return new AuthError("same_password", { cause: error });
  }

  if (
    error.code === "session_not_found" ||
    error.code === "refresh_token_not_found" ||
    error.status === 401
  ) {
    return new AuthError("session_expired", { cause: error });
  }

  return mapSupabaseAuthError(error);
}

function isRateLimited(error: SupabaseErrorLike): boolean {
  return (
    error.code === "over_request_rate_limit" ||
    error.code === "over_email_send_rate_limit" ||
    error.status === 429
  );
}
