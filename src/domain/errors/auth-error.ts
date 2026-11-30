export type AuthErrorCode =
  | "invalid_credentials"
  | "email_not_confirmed"
  | "rate_limited"
  | "account_inactive"
  | "not_authorized"
  | "weak_password"
  | "same_password"
  | "session_expired"
  | "unexpected";

export class AuthError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, options?: ErrorOptions) {
    super(code, options);
    this.name = "AuthError";
    this.code = code;
  }
}
