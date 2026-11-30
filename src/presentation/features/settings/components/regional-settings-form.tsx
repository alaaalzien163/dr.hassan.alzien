"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type { Locale } from "@/i18n/config";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";

import { initialSettingsActionState } from "../actions/settings-action-types";
import { updateRegionalSettingsAction } from "../actions/update-regional-settings-action";
import { FormFeedback } from "./form-feedback";
import { TimezoneCombobox } from "./timezone-combobox";

type RegionalField = "countryCode" | "currencyCode" | "timeZone";

export function RegionalSettingsForm({
  locale,
  settings,
}: {
  locale: Locale;
  settings: ClinicSettings;
}) {
  const t = useTranslations("Settings");
  const [state, formAction, isPending] = useActionState(
    updateRegionalSettingsAction,
    initialSettingsActionState,
  );

  function errorFor(field: RegionalField): string | undefined {
    if (state.status !== "error") {
      return undefined;
    }

    const code = state.fieldErrors?.[field];

    return code ? t(`validation.${code}`) : undefined;
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input name="locale" type="hidden" value={locale} />

      <FormFeedback state={state} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          error={errorFor("countryCode")}
          hint={t("regional.countryHint")}
          id="countryCode"
          label={t("regional.country")}
        >
          <Input
            aria-describedby={
              errorFor("countryCode") ? "countryCode-error" : undefined
            }
            autoCapitalize="characters"
            autoComplete="country"
            className="uppercase"
            defaultValue={settings.countryCode ?? ""}
            dir="ltr"
            id="countryCode"
            invalid={Boolean(errorFor("countryCode"))}
            maxLength={2}
            name="countryCode"
            placeholder={t("regional.countryPlaceholder")}
            spellCheck={false}
          />
        </Field>

        <Field
          error={errorFor("currencyCode")}
          hint={t("regional.currencyHint")}
          id="currencyCode"
          label={t("regional.currency")}
        >
          <Input
            aria-describedby={
              errorFor("currencyCode") ? "currencyCode-error" : undefined
            }
            autoCapitalize="characters"
            className="uppercase"
            defaultValue={settings.currencyCode ?? ""}
            dir="ltr"
            id="currencyCode"
            invalid={Boolean(errorFor("currencyCode"))}
            maxLength={3}
            name="currencyCode"
            placeholder={t("regional.currencyPlaceholder")}
            spellCheck={false}
          />
        </Field>

        <Field
          className="sm:col-span-2"
          error={errorFor("timeZone")}
          hint={t("regional.timezoneHint")}
          id="timeZone"
          label={t("regional.timezone")}
        >
          <TimezoneCombobox
            defaultValue={settings.timeZone ?? ""}
            describedBy={errorFor("timeZone") ? "timeZone-error" : undefined}
            id="timeZone"
            invalid={Boolean(errorFor("timeZone"))}
            name="timeZone"
            placeholder={t("regional.timezonePlaceholder")}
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
