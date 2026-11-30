import type {
  SignInField,
  SignInFieldError,
} from "@/application/validation/auth";
import type { AuthErrorCode } from "@/domain/errors/auth-error";

export type SignInActionErrorCode =
  | AuthErrorCode
  | "validation"
  | "configuration";

export type SignInActionState =
  | { status: "idle" }
  | {
      status: "error";
      errorCode: SignInActionErrorCode;
      fieldErrors?: Partial<Record<SignInField, SignInFieldError>>;
    };

export const initialSignInState: SignInActionState = { status: "idle" };
