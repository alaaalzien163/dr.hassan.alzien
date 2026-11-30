"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";

import { signInAction } from "../actions/sign-in-action";
import { initialSignInState } from "../actions/types";

export function LoginForm({ locale }: { locale: Locale }) {
  const t = useTranslations("Auth");
  const [state, formAction, isPending] = useActionState(
    signInAction,
    initialSignInState,
  );
  const [showPassword, setShowPassword] = useState(false);

  const errorCode = state.status === "error" ? state.errorCode : undefined;
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  const emailError = fieldErrors?.email
    ? t(`validation.${fieldErrors.email}`)
    : undefined;
  const passwordError = fieldErrors?.password
    ? t(`validation.${fieldErrors.password}`)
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
          autoComplete="username"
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

      <Field error={passwordError} id="password" label={t("password")}>
        <div className="relative">
          <Input
            aria-describedby={passwordError ? "password-error" : undefined}
            autoComplete="current-password"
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
            className={cn(
              "absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-e-xl text-slate-400 transition-colors hover:text-slate-700",
            )}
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

      <Button
        className="w-full"
        isLoading={isPending}
        size="lg"
        type="submit"
      >
        {isPending ? t("submitting") : t("submit")}
      </Button>

      <p className="text-center text-xs leading-6 text-slate-500">
        <Link
          className="font-semibold text-brand-700 hover:text-brand-800 hover:underline"
          href={`/${locale}/forgot-password`}
        >
          {t("forgotPassword")}
        </Link>
      </p>
    </form>
  );
}
