"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type { Locale } from "@/i18n/config";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";

import { initialSettingsActionState } from "../actions/settings-action-types";
import { updateInvoiceSettingsAction } from "../actions/update-invoice-settings-action";
import { FormFeedback } from "./form-feedback";

export function InvoiceSettingsForm({
  locale,
  settings,
}: {
  locale: Locale;
  settings: ClinicSettings;
}) {
  const t = useTranslations("Settings");
  const [state, formAction, isPending] = useActionState(
    updateInvoiceSettingsAction,
    initialSettingsActionState,
  );

  const prefixError =
    state.status === "error" ? state.fieldErrors?.invoicePrefix : undefined;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input name="locale" type="hidden" value={locale} />

      <FormFeedback state={state} />

      <Field
        error={prefixError ? t(`validation.${prefixError}`) : undefined}
        hint={t("invoice.prefixHint")}
        id="invoicePrefix"
        label={t("invoice.prefix")}
      >
        <Input
          aria-describedby={
            prefixError ? "invoicePrefix-error" : undefined
          }
          autoComplete="off"
          defaultValue={settings.invoicePrefix ?? ""}
          dir="ltr"
          id="invoicePrefix"
          invalid={Boolean(prefixError)}
          maxLength={24}
          name="invoicePrefix"
          placeholder={t("invoice.prefixPlaceholder")}
          spellCheck={false}
        />
      </Field>

      <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-500">
        {t("invoice.notIssued")}
      </p>

      <div className="flex justify-end border-t border-slate-100 pt-5">
        <Button isLoading={isPending} type="submit">
          {isPending ? t("saving") : t("save")}
        </Button>
      </div>
    </form>
  );
}
