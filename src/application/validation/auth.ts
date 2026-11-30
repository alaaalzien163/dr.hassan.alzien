import { z } from "zod";

export type SignInField = "email" | "password";
export type SignInFieldError = "required" | "invalid_email" | "too_long";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "required")
    .max(254, "too_long")
    .refine((value) => EMAIL_PATTERN.test(value), "invalid_email"),
  password: z.string().min(1, "required").max(200, "too_long"),
});

export type SignInInput = z.infer<typeof signInSchema>;

export function mapSignInFieldErrors(
  error: z.ZodError<SignInInput>,
): Partial<Record<SignInField, SignInFieldError>> {
  const fieldErrors: Partial<Record<SignInField, SignInFieldError>> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (field !== "email" && field !== "password") {
      continue;
    }

    fieldErrors[field] ??= issue.message as SignInFieldError;
  }

  return fieldErrors;
}
