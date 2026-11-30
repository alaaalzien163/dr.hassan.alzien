import type { AuthRepository } from "@/domain/repositories/auth-repository";
import { AuthError, type AuthErrorCode } from "@/domain/errors/auth-error";

import { err, ok, type Result } from "../../result";
import {
  forgotPasswordSchema,
  mapEmailFieldErrors,
  type EmailField,
  type EmailFieldError,
} from "../../validation/password";

export type RequestPasswordResetFailure =
  | {
      type: "validation";
      fieldErrors: Partial<Record<EmailField, EmailFieldError>>;
    }
  | { type: "auth"; code: AuthErrorCode };

export class RequestPasswordResetUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  async execute(input: {
    email: string;
    redirectTo: string;
  }): Promise<Result<void, RequestPasswordResetFailure>> {
    const parsed = forgotPasswordSchema.safeParse({ email: input.email });

    if (!parsed.success) {
      return err({
        type: "validation",
        fieldErrors: mapEmailFieldErrors(parsed.error),
      });
    }

    try {
      await this.authRepository.requestPasswordReset(
        parsed.data.email,
        input.redirectTo,
      );

      return ok(undefined);
    } catch (error) {
      if (error instanceof AuthError) {
        return err({ type: "auth", code: error.code });
      }

      return err({ type: "auth", code: "unexpected" });
    }
  }
}
