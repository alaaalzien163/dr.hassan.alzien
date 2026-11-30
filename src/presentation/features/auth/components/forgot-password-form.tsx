"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";

import { requestPasswordResetAction } from "../actions/request-password-reset-action";
import { initialRequestPasswordResetState } from "../actions/password-types";

export function ForgotPasswordForm({ locale }: { locale: Locale }) {
  const t = useTranslations("Auth");
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    initialRequestPasswordResetState,
  );

  if (state.status === "sent") {
    return <Alert variant="success">{t("resetLinkSent")}</Alert>;
  }

  const errorCode = state.status === "error" ? state.errorCode : undefined;
  const emailError =
    state.status === "error" && state.fieldErrors?.email
      ? t(`validation.${state.fieldErrors.email}`)
      : undefined;
  const showAlert = errorCode !== undefined && errorCode !== "validation";

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input name="locale" type="hidden" value={locale} />

      {showAlert ? (
        <Alert variant="error">{t(`errors.${errorCode}`)}</Alert>
      ) : null}

      <Field error={emailError} id="email" label={t("email")}>
        <Input
          aria-describedby={emailError ? "email-error" : undefined}
          autoComplete="email"
          autoFocus
          dir="ltr"
          id="email"
          inputMode="email"
          invalid={Boolean(emailError)}
          name="email"
          placeholder={t("emailPlaceholder")}
          required
          type="email"
        />
      </Field>

      <Button
        className="w-full"
        isLoading={isPending}
        size="lg"
        type="submit"
      >
        {isPending ? t("sendingResetLink") : t("sendResetLink")}
      </Button>
    </form>
  );
}
