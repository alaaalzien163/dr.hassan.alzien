"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type { Locale } from "@/i18n/config";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";
import { Textarea } from "@/presentation/components/ui/textarea";

import { updateGeneralSettingsAction } from "../actions/update-general-settings-action";
import { initialSettingsActionState } from "../actions/settings-action-types";
import { FormFeedback } from "./form-feedback";

type GeneralField =
  | "clinicNameAr"
  | "clinicNameEn"
  | "phone"
  | "email"
  | "addressAr"
  | "addressEn";

export function GeneralSettingsForm({
  locale,
  settings,
}: {
  locale: Locale;
  settings: ClinicSettings;
}) {
  const t = useTranslations("Settings");
  const [state, formAction, isPending] = useActionState(
    updateGeneralSettingsAction,
    initialSettingsActionState,
  );

  function errorFor(field: GeneralField): string | undefined {
    if (state.status !== "error") {
      return undefined;
    }

    const code = state.fieldErrors?.[field];

    return code ? t(`validation.${code}`) : undefined;
  }

  const hasFieldErrors =
    state.status === "error" && state.errorCode === "validation";

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input name="locale" type="hidden" value={locale} />

      <FormFeedback state={state} />

      {hasFieldErrors && !Object.keys(state.fieldErrors ?? {}).length ? (
        <p className="text-sm text-rose-600">{t("errors.validation")}</p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          error={errorFor("clinicNameAr")}
          id="clinicNameAr"
          label={t("general.clinicNameAr")}
        >
          <Input
            aria-describedby={
              errorFor("clinicNameAr") ? "clinicNameAr-error" : undefined
            }
            autoComplete="organization"
            defaultValue={settings.clinicNameAr ?? ""}
            dir="rtl"
            id="clinicNameAr"
            invalid={Boolean(errorFor("clinicNameAr"))}
            lang="ar"
            maxLength={120}
            name="clinicNameAr"
            placeholder={t("general.clinicNameArPlaceholder")}
          />
        </Field>

        <Field
          error={errorFor("clinicNameEn")}
          id="clinicNameEn"
          label={t("general.clinicNameEn")}
        >
          <Input
            aria-describedby={
              errorFor("clinicNameEn") ? "clinicNameEn-error" : undefined
            }
            autoComplete="organization"
            defaultValue={settings.clinicNameEn ?? ""}
            dir="ltr"
            id="clinicNameEn"
            invalid={Boolean(errorFor("clinicNameEn"))}
            lang="en"
            maxLength={120}
            name="clinicNameEn"
            placeholder={t("general.clinicNameEnPlaceholder")}
          />
        </Field>

        <Field
          error={errorFor("phone")}
          hint={t("optional")}
          id="phone"
          label={t("general.phone")}
        >
          <Input
            aria-describedby={errorFor("phone") ? "phone-error" : undefined}
            autoComplete="tel"
            defaultValue={settings.phone ?? ""}
            dir="ltr"
            id="phone"
            inputMode="tel"
            invalid={Boolean(errorFor("phone"))}
            maxLength={30}
            name="phone"
            placeholder={t("general.phonePlaceholder")}
            type="tel"
          />
        </Field>

        <Field
          error={errorFor("email")}
          hint={t("optional")}
          id="email"
          label={t("general.email")}
        >
          <Input
            aria-describedby={errorFor("email") ? "email-error" : undefined}
            autoComplete="email"
            defaultValue={settings.email ?? ""}
            dir="ltr"
            id="email"
            inputMode="email"
            invalid={Boolean(errorFor("email"))}
            maxLength={254}
            name="email"
            placeholder={t("general.emailPlaceholder")}
            type="email"
          />
        </Field>

        <Field
          className="sm:col-span-2"
          error={errorFor("addressAr")}
          hint={t("optional")}
          id="addressAr"
          label={t("general.addressAr")}
        >
          <Textarea
            aria-describedby={
              errorFor("addressAr") ? "addressAr-error" : undefined
            }
            defaultValue={settings.addressAr ?? ""}
            dir="rtl"
            id="addressAr"
            invalid={Boolean(errorFor("addressAr"))}
            lang="ar"
            maxLength={300}
            name="addressAr"
            placeholder={t("general.addressArPlaceholder")}
            rows={3}
          />
        </Field>

        <Field
          className="sm:col-span-2"
          error={errorFor("addressEn")}
          hint={t("optional")}
          id="addressEn"
          label={t("general.addressEn")}
        >
          <Textarea
            aria-describedby={
              errorFor("addressEn") ? "addressEn-error" : undefined
            }
            defaultValue={settings.addressEn ?? ""}
            dir="ltr"
            id="addressEn"
            invalid={Boolean(errorFor("addressEn"))}
            lang="en"
            maxLength={300}
            name="addressEn"
            placeholder={t("general.addressEnPlaceholder")}
            rows={3}
          />
        </Field>
      </div>

      <div className="flex justify-end border-t border-slate-100 pt-5">
        <Button isLoading={isPending} type="submit">
          {isPending ? t("saving") : t("save")}
        </Button>
      </div>
    </form>
  );
}
