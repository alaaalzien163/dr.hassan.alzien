"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";

import { formatMoneyInput } from "@/domain/policies/money";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";

import { initialInvoiceActionState } from "../actions/invoice-action-types";
import { setInvoiceDiscountAction } from "../actions/set-invoice-discount-action";

export function InvoiceDiscountForm({
  locale,
  invoiceId,
  discountMinor,
}: {
  locale: Locale;
  invoiceId: string;
  discountMinor: number;
}) {
  const t = useTranslations("Invoices.editor");
  const tErrors = useTranslations("Invoices.errors");
  const tValidation = useTranslations("Invoices.validation");
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    setInvoiceDiscountAction,
    initialInvoiceActionState,
  );

  useEffect(() => {
    if (state.status === "saved") {
      router.refresh();
    }
  }, [state, router]);

  return (
    <form action={formAction} className="space-y-4">
      <input name="locale" type="hidden" value={locale} />
      <input name="invoiceId" type="hidden" value={invoiceId} />

      {state.status === "error" ? (
        <Alert variant="error">
          {state.errorCode === "validation"
            ? tErrors("validation")
            : tErrors(state.errorCode)}
        </Alert>
      ) : null}

      <Field
        error={
          state.status === "error" && state.fieldErrors?.discountAmount
            ? tValidation(state.fieldErrors.discountAmount)
            : undefined
        }
        hint={t("discountHint")}
        id="invoice-discount"
        label={t("discountAmount")}
      >
        <Input
          defaultValue={formatMoneyInput(discountMinor)}
          id="invoice-discount"
          inputMode="decimal"
          key={`invoice-discount-${discountMinor}`}
          maxLength={16}
          name="discountAmount"
          required
        />
      </Field>

      <div className="flex justify-end">
        <Button disabled={isPending} size="sm" type="submit" variant="secondary">
          {isPending ? t("applying") : t("applyDiscount")}
        </Button>
      </div>
    </form>
  );
}
