"use client";

import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";

import { initialUpdatePasswordState } from "../actions/password-types";
import { updatePasswordAction } from "../actions/update-password-action";

export function ResetPasswordForm({ locale }: { locale: Locale }) {
  const t = useTranslations("Auth");
  const [state, formAction, isPending] = useActionState(
    updatePasswordAction,
    initialUpdatePasswordState,
  );
  const [showPassword, setShowPassword] = useState(false);

  const errorCode = state.status === "error" ? state.errorCode : undefined;
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  const passwordError = fieldErrors?.password
    ? t(`validation.${fieldErrors.password}`)
    : undefined;
  const confirmError = fieldErrors?.confirmPassword
    ? t(`validation.${fieldErrors.confirmPassword}`)
    : undefined;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input name="locale" type="hidden" value={locale} />

      {errorCode && errorCode !== "validation" ? (
        <Alert variant="error">{t(`errors.${errorCode}`)}</Alert>
      ) : null}

      <Field
        error={passwordError}
        hint={t("passwordHint")}
        id="password"
        label={t("newPassword")}
      >
        <div className="relative">
          <Input
            aria-describedby={passwordError ? "password-error" : undefined}
            autoComplete="new-password"
            className="pe-12"
            dir="ltr"
            id="password"
            invalid={Boolean(passwordError)}
            name="password"
            placeholder={t("passwordPlaceholder")}
            required
            type={showPassword ? "text" : "password"}
          />
          <button
            aria-label={showPassword ? t("hidePassword") : t("showPassword")}
            className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-e-xl text-slate-400 transition-colors hover:text-slate-700"
            onClick={() => setShowPassword((current) => !current)}
            type="button"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" className="size-4" />
            ) : (
              <Eye aria-hidden="true" className="size-4" />
            )}
          </button>
        </div>
      </Field>

      <Field
        error={confirmError}
        id="confirmPassword"
        label={t("confirmPassword")}
      >
        <Input
          aria-describedby={confirmError ? "confirmPassword-error" : undefined}
          autoComplete="new-password"
          dir="ltr"
          id="confirmPassword"
          invalid={Boolean(confirmError)}
          name="confirmPassword"
          placeholder={t("confirmPasswordPlaceholder")}
          required
          type={showPassword ? "text" : "password"}
        />
      </Field>

      <Button
        className="w-full"
        isLoading={isPending}
        size="lg"
        type="submit"
      >
        {isPending ? t("updatingPassword") : t("updatePassword")}
      </Button>
    </form>
  );
}
