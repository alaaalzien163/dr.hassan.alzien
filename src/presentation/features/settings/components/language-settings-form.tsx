"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState } from "react";

import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Select } from "@/presentation/components/ui/select";

import { initialSettingsActionState } from "../actions/settings-action-types";
import { updateDefaultLanguageAction } from "../actions/update-default-language-action";
import { FormFeedback } from "./form-feedback";

export function LanguageSettingsForm({
  locale,
  settings,
}: {
  locale: Locale;
  settings: ClinicSettings;
}) {
  const t = useTranslations("Settings");
  const pathname = usePathname();
  const [state, formAction, isPending] = useActionState(
    updateDefaultLanguageAction,
    initialSettingsActionState,
  );

  const supported = settings.supportedLanguages.length
    ? settings.supportedLanguages
    : ["ar", "en"];

  return (
    <form action={formAction} className="space-y-5">
      <input name="locale" type="hidden" value={locale} />
      <input name="path" type="hidden" value={pathname} />

      <FormFeedback state={state} />

      {state.status === "error" && state.errorCode === "validation" ? (
        <p className="text-sm text-rose-600">{t("errors.validation")}</p>
      ) : null}

      <div className="space-y-2">
        <p className="text-sm font-semibold text-slate-700">
          {t("languages.supported")}
        </p>
        <div className="flex flex-wrap gap-2">
          {supported.map((code) => (
            <Badge key={code} variant="brand">
              {code === "ar"
                ? t("languages.arabic")
                : code === "en"
                  ? t("languages.english")
                  : code}
            </Badge>
          ))}
        </div>
        <p className="text-xs leading-6 text-slate-500">
          {t("languages.supportedHint")}
        </p>
      </div>

      <Field
        hint={t("languages.defaultHint")}
        id="defaultLanguage"
        label={t("languages.default")}
      >
        <Select
          defaultValue={settings.defaultLanguage ?? ""}
          id="defaultLanguage"
          name="defaultLanguage"
          required
        >
          {settings.defaultLanguage === null ? (
            <option disabled value="">
              {t("languages.notSet")}
            </option>
          ) : null}
          <option value="ar">{t("languages.arabic")}</option>
          <option value="en">{t("languages.english")}</option>
        </Select>
      </Field>

      <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-500">
        {t("languages.note")}
      </p>

      <div className="flex justify-end border-t border-slate-100 pt-5">
        <Button isLoading={isPending} type="submit">
          {isPending ? t("saving") : t("languages.saveDefault")}
        </Button>
      </div>
    </form>
  );
}
