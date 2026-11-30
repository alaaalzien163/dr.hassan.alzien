import type { AuthRepository } from "@/domain/repositories/auth-repository";
import { AuthError, type AuthErrorCode } from "@/domain/errors/auth-error";

import { err, ok, type Result } from "../../result";
import {
  mapPasswordFieldErrors,
  resetPasswordSchema,
  type PasswordField,
  type PasswordFieldError,
} from "../../validation/password";

export type UpdatePasswordFailure =
  | {
      type: "validation";
      fieldErrors: Partial<Record<PasswordField, PasswordFieldError>>;
    }
  | { type: "auth"; code: AuthErrorCode };

export class UpdatePasswordUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  async execute(input: {
    password: string;
    confirmPassword: string;
  }): Promise<Result<void, UpdatePasswordFailure>> {
    const parsed = resetPasswordSchema.safeParse(input);

    if (!parsed.success) {
      return err({
        type: "validation",
        fieldErrors: mapPasswordFieldErrors(parsed.error),
      });
    }

    try {
      await this.authRepository.updatePassword(parsed.data.password);
      return ok(undefined);
    } catch (error) {
      if (error instanceof AuthError) {
        return err({ type: "auth", code: error.code });
      }

      return err({ type: "auth", code: "unexpected" });
    }
  }
}
