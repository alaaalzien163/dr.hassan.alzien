import { AuthError, type AuthErrorCode } from "@/domain/errors/auth-error";
import type { AuthenticatedUser } from "@/domain/entities/authenticated-user";
import type { AuthRepository } from "@/domain/repositories/auth-repository";

import { err, ok, type Result } from "../../result";
import {
  mapSignInFieldErrors,
  signInSchema,
  type SignInField,
  type SignInFieldError,
  type SignInInput,
} from "../../validation/auth";

export type SignInFailure =
  | {
      type: "validation";
      fieldErrors: Partial<Record<SignInField, SignInFieldError>>;
    }
  | { type: "auth"; code: AuthErrorCode };

export class SignInUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  async execute(
    input: SignInInput,
  ): Promise<Result<AuthenticatedUser, SignInFailure>> {
    const parsed = signInSchema.safeParse(input);

    if (!parsed.success) {
      return err({
        type: "validation",
        fieldErrors: mapSignInFieldErrors(parsed.error),
      });
    }

    try {
      const user = await this.authRepository.signInWithPassword(parsed.data);
      return ok(user);
    } catch (error) {
      if (error instanceof AuthError) {
        return err({ type: "auth", code: error.code });
      }

      return err({ type: "auth", code: "unexpected" });
    }
  }
}
