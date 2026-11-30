"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useState } from "react";

import {
  ALLOWED_LOGO_TYPES,
  MAX_LOGO_SIZE_BYTES,
} from "@/application/validation/clinic-logo";
import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type { Locale } from "@/i18n/config";
import { LogoMark } from "@/presentation/components/brand/logo-mark";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";

import { initialSettingsActionState } from "../actions/settings-action-types";
import { uploadClinicLogoAction } from "../actions/upload-clinic-logo-action";
import { FormFeedback } from "./form-feedback";

type ClientLogoError = "logo_too_large" | "logo_type_invalid";

const SERVER_LOGO_ERRORS = [
  "logo_missing",
  "logo_too_large",
  "logo_type_invalid",
] as const;

export function LogoSettingsForm({
  locale,
  settings,
  logoUrl,
}: {
  locale: Locale;
  settings: ClinicSettings;
  logoUrl: string | null;
}) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    uploadClinicLogoAction,
    initialSettingsActionState,
  );
  const [clientError, setClientError] = useState<ClientLogoError | null>(null);

  useEffect(() => {
    if (state.status === "saved") {
      router.refresh();
    }
  }, [state, router]);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      setClientError(null);
      return;
    }

    if (file.size > MAX_LOGO_SIZE_BYTES) {
      setClientError("logo_too_large");
      return;
    }

    if (
      file.type &&
      !(ALLOWED_LOGO_TYPES as readonly string[]).includes(file.type)
    ) {
      setClientError("logo_type_invalid");
      return;
    }

    setClientError(null);
  }

  const serverLogoError =
    state.status === "error" &&
    (SERVER_LOGO_ERRORS as readonly string[]).includes(state.errorCode)
      ? t(`errors.${state.errorCode}`)
      : undefined;

  const fileError = clientError
    ? t(`errors.${clientError}`)
    : serverLogoError;

  return (
    <form action={formAction} className="space-y-5">
      <input name="locale" type="hidden" value={locale} />

      <FormFeedback state={state} />

      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          {logoUrl ? (
            <Image
              alt={t("logo.previewAlt")}
              className="size-full object-contain"
              height={112}
              src={logoUrl}
              unoptimized
              width={112}
            />
          ) : (
            <LogoMark className="size-14" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <Field
            error={fileError}
            hint={t("logo.hint")}
            id="logo"
            label={t("logo.choose")}
          >
            <Input
              accept="image/jpeg,image/png,image/webp"
              className="h-auto py-2 file:me-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
              id="logo"
              name="logo"
              onChange={handleFileChange}
              type="file"
            />
          </Field>

          <p className="text-xs leading-6 text-slate-500">
            {t("logo.formats")}
          </p>

          {settings.logoPath && !logoUrl ? (
            <Alert variant="info">{t("logo.previewUnavailable")}</Alert>
          ) : null}
        </div>
      </div>

      <div className="flex justify-end border-t border-slate-100 pt-5">
        <Button
          disabled={Boolean(clientError)}
          isLoading={isPending}
          type="submit"
        >
          {isPending ? t("saving") : t("logo.upload")}
        </Button>
      </div>
    </form>
  );
}
