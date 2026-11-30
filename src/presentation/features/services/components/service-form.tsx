"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState } from "react";

import type { Service } from "@/domain/entities/service";
import { formatServicePriceInput } from "@/domain/policies/service";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";
import { Select } from "@/presentation/components/ui/select";
import { Textarea } from "@/presentation/components/ui/textarea";

import { createServiceAction } from "../actions/create-service-action";
import { initialServiceActionState } from "../actions/service-action-types";
import { updateServiceAction } from "../actions/update-service-action";

export function ServiceForm({
  locale,
  mode,
  service,
  currencyCode,
}: {
  locale: Locale;
  mode: "create" | "edit";
  service?: Service;
  currencyCode: string | null;
}) {
  const t = useTranslations("Services");
  const router = useRouter();
  const action = mode === "create" ? createServiceAction : updateServiceAction;
  const [state, formAction, isPending] = useActionState(
    action,
    initialServiceActionState,
  );

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const hasNonFieldError =
    state.status === "error" && state.errorCode !== "validation";
  const priceHint = currencyCode
    ? t("form.priceHintCurrency", { currency: currencyCode })
    : t("form.priceHint");

  return (
    <form action={formAction} className="space-y-5">
      <input name="locale" type="hidden" value={locale} />
      {service ? (
        <>
          <input name="serviceId" type="hidden" value={service.id} />
          <input name="updatedAt" type="hidden" value={service.updatedAt} />
        </>
      ) : null}

      {hasNonFieldError ? (
        <Alert variant="error">{t(`errors.${state.errorCode}`)}</Alert>
      ) : null}

      <section className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
          {t("form.sections.identity")}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            error={
              fieldErrors?.nameAr ? t(`fields.${fieldErrors.nameAr}`) : undefined
            }
            id="nameAr"
            label={t("form.nameAr")}
          >
            <Input
              defaultValue={service?.nameAr ?? ""}
              dir="rtl"
              id="nameAr"
              invalid={Boolean(fieldErrors?.nameAr)}
              lang="ar"
              maxLength={120}
              name="nameAr"
              placeholder={t("form.nameArPlaceholder")}
              required
            />
          </Field>

          <Field
            error={
              fieldErrors?.nameEn ? t(`fields.${fieldErrors.nameEn}`) : undefined
            }
            id="nameEn"
            label={t("form.nameEn")}
          >
            <Input
              defaultValue={service?.nameEn ?? ""}
              dir="ltr"
              id="nameEn"
              invalid={Boolean(fieldErrors?.nameEn)}
              lang="en"
              maxLength={120}
              name="nameEn"
              placeholder={t("form.nameEnPlaceholder")}
              required
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            error={
              fieldErrors?.descriptionAr
                ? t(`fields.${fieldErrors.descriptionAr}`)
                : undefined
            }
            id="descriptionAr"
            label={t("form.descriptionAr")}
          >
            <Textarea
              defaultValue={service?.descriptionAr ?? ""}
              dir="rtl"
              id="descriptionAr"
              invalid={Boolean(fieldErrors?.descriptionAr)}
              lang="ar"
              maxLength={1000}
              name="descriptionAr"
              placeholder={t("form.descriptionArPlaceholder")}
            />
          </Field>

          <Field
            error={
              fieldErrors?.descriptionEn
                ? t(`fields.${fieldErrors.descriptionEn}`)
                : undefined
            }
            id="descriptionEn"
            label={t("form.descriptionEn")}
          >
            <Textarea
              defaultValue={service?.descriptionEn ?? ""}
              dir="ltr"
              id="descriptionEn"
              invalid={Boolean(fieldErrors?.descriptionEn)}
              lang="en"
              maxLength={1000}
              name="descriptionEn"
              placeholder={t("form.descriptionEnPlaceholder")}
            />
          </Field>
        </div>
      </section>

      <section className="space-y-4 border-t border-slate-100 pt-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
          {t("form.sections.pricing")}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            error={
              fieldErrors?.defaultPrice
                ? t(`fields.${fieldErrors.defaultPrice}`)
                : undefined
            }
            hint={priceHint}
            id="defaultPrice"
            label={t("form.defaultPrice")}
          >
            <Input
              className="text-start"
              defaultValue={
                service ? formatServicePriceInput(service.defaultPriceMinor) : ""
              }
              dir="ltr"
              id="defaultPrice"
              inputMode="decimal"
              invalid={Boolean(fieldErrors?.defaultPrice)}
              maxLength={15}
              name="defaultPrice"
              placeholder="0.00"
              required
            />
          </Field>

          <Field
            error={
              fieldErrors?.isActive
                ? t(`fields.${fieldErrors.isActive}`)
                : undefined
            }
            id="isActive"
            label={t("form.status")}
          >
            <Select
              defaultValue={service ? String(service.isActive) : "true"}
              id="isActive"
              invalid={Boolean(fieldErrors?.isActive)}
              name="isActive"
            >
              <option value="true">{t("status.active")}</option>
              <option value="false">{t("status.inactive")}</option>
            </Select>
          </Field>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        <Button onClick={() => router.back()} type="button" variant="secondary">
          {t("form.cancel")}
        </Button>
        <Button isLoading={isPending} type="submit">
          {isPending ? t("form.saving") : t("form.save")}
        </Button>
      </div>
    </form>
  );
}
