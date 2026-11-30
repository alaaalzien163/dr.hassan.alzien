import { z } from "zod";

export type EmailField = "email";
export type EmailFieldError = "required" | "invalid_email" | "too_long";

export type PasswordField = "password" | "confirmPassword";
export type PasswordFieldError =
  | "required"
  | "too_short"
  | "too_long"
  | "mismatch";

export const MIN_PASSWORD_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const emailField = z
  .string()
  .trim()
  .min(1, "required")
  .max(254, "too_long")
  .refine((value) => EMAIL_PATTERN.test(value), "invalid_email");

export const forgotPasswordSchema = z.object({ email: emailField });

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

const passwordField = z
  .string()
  .min(1, "required")
  .min(MIN_PASSWORD_LENGTH, "too_short")
  .max(200, "too_long");

export const resetPasswordSchema = z
  .object({
    password: passwordField,
    confirmPassword: z.string().min(1, "required").max(200, "too_long"),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "mismatch",
    path: ["confirmPassword"],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export function mapEmailFieldErrors(
  error: z.ZodError<ForgotPasswordInput>,
): Partial<Record<EmailField, EmailFieldError>> {
  return pickFirstIssue(error, ["email"]) as Partial<
    Record<EmailField, EmailFieldError>
  >;
}

export function mapPasswordFieldErrors(
  error: z.ZodError<ResetPasswordInput>,
): Partial<Record<PasswordField, PasswordFieldError>> {
  return pickFirstIssue(error, ["password", "confirmPassword"]) as Partial<
    Record<PasswordField, PasswordFieldError>
  >;
}

function pickFirstIssue<T extends string>(
  error: z.ZodError,
  fields: readonly T[],
): Partial<Record<T, string>> {
  const result: Partial<Record<T, string>> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (typeof field !== "string" || !fields.includes(field as T)) {
      continue;
    }

    const key = field as T;
    result[key] ??= issue.message;
  }

  return result;
}
