import type {
  EmailField,
  EmailFieldError,
  PasswordField,
  PasswordFieldError,
} from "@/application/validation/password";
import type { AuthErrorCode } from "@/domain/errors/auth-error";

export type PasswordActionErrorCode =
  | AuthErrorCode
  | "validation"
  | "configuration";

export type RequestPasswordResetActionState =
  | { status: "idle" }
  | { status: "sent" }
  | {
      status: "error";
      errorCode: PasswordActionErrorCode;
      fieldErrors?: Partial<Record<EmailField, EmailFieldError>>;
    };

export const initialRequestPasswordResetState: RequestPasswordResetActionState =
  { status: "idle" };

export type UpdatePasswordActionState =
  | { status: "idle" }
  | {
      status: "error";
      errorCode: PasswordActionErrorCode;
      fieldErrors?: Partial<Record<PasswordField, PasswordFieldError>>;
    };

export const initialUpdatePasswordState: UpdatePasswordActionState = {
  status: "idle",
};
