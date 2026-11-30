"use client";

import { Banknote } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import { PAYMENT_NOTES_MAX_LENGTH } from "@/domain/policies/invoice";
import { formatMoneyInput } from "@/domain/policies/money";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";
import { Textarea } from "@/presentation/components/ui/textarea";

import { initialInvoiceActionState } from "../actions/invoice-action-types";
import type { InvoiceActionState } from "../actions/invoice-action-types";
import { recordCashPaymentAction } from "../actions/record-cash-payment-action";
import { formatInvoiceMoney } from "../lib/format";
import { InvoiceDialog } from "./invoice-dialog";

export function RecordPaymentDialog({
  locale,
  invoiceId,
  remainingMinor,
  currencyCode,
}: {
  locale: Locale;
  invoiceId: string;
  remainingMinor: number;
  currencyCode: string | null;
}) {
  const t = useTranslations("Invoices.detail");
  const tErrors = useTranslations("Invoices.errors");
  const tValidation = useTranslations("Invoices.validation");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(
    async (previous: InvoiceActionState, formData: FormData) => {
      const next = await recordCashPaymentAction(previous, formData);

      if (next.status === "saved") {
        setOpen(false);
        router.refresh();
      }

      return next;
    },
    initialInvoiceActionState,
  );

  return (
    <>
      <Button onClick={() => setOpen(true)} type="button">
        <Banknote aria-hidden="true" className="size-4" />
        {t("recordPayment")}
      </Button>

      <InvoiceDialog
        onClose={() => setOpen(false)}
        open={open}
        title={t("recordPaymentTitle")}
      >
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

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm">
            <p className="font-semibold text-slate-900">
              {t("paymentMethod")}: {t("cash")}
            </p>
            <p className="mt-1 text-slate-500">
              {t("remainingHint", {
                amount: formatInvoiceMoney(
                  remainingMinor,
                  locale,
                  currencyCode,
                ),
              })}
            </p>
          </div>

          <Field
            error={
              state.status === "error" && state.fieldErrors?.amount
                ? tValidation(state.fieldErrors.amount)
                : undefined
            }
            id="payment-amount"
            label={t("paymentAmount")}
          >
            <Input
              defaultValue={formatMoneyInput(remainingMinor)}
              id="payment-amount"
              inputMode="decimal"
              key={`payment-amount-${remainingMinor}`}
              maxLength={16}
              name="amount"
              required
            />
          </Field>

          <Field
            error={
              state.status === "error" && state.fieldErrors?.notes
                ? tValidation(state.fieldErrors.notes)
                : undefined
            }
            id="payment-notes"
            label={t("paymentNotes")}
          >
            <Textarea
              id="payment-notes"
              maxLength={PAYMENT_NOTES_MAX_LENGTH}
              name="notes"
              placeholder={t("paymentNotesPlaceholder")}
            />
          </Field>

          <div className="flex justify-end gap-2">
            <Button
              onClick={() => setOpen(false)}
              type="button"
              variant="secondary"
            >
              {t("cancel")}
            </Button>
            <Button disabled={isPending} type="submit">
              {isPending ? t("recording") : t("record")}
            </Button>
          </div>
        </form>
      </InvoiceDialog>
    </>
  );
}
