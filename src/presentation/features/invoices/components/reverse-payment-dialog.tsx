"use client";

import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import { PAYMENT_REVERSAL_REASON_MAX_LENGTH } from "@/domain/policies/invoice";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Textarea } from "@/presentation/components/ui/textarea";

import { initialInvoiceActionState } from "../actions/invoice-action-types";
import type { InvoiceActionState } from "../actions/invoice-action-types";
import { reversePaymentAction } from "../actions/reverse-payment-action";
import { InvoiceDialog } from "./invoice-dialog";

export function ReversePaymentDialog({
  locale,
  paymentId,
  invoiceId,
  label,
}: {
  locale: Locale;
  paymentId: string;
  invoiceId?: string;
  label: string;
}) {
  const t = useTranslations("Invoices.detail");
  const tErrors = useTranslations("Invoices.errors");
  const tValidation = useTranslations("Invoices.validation");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(
    async (previous: InvoiceActionState, formData: FormData) => {
      const next = await reversePaymentAction(previous, formData);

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
      <Button onClick={() => setOpen(true)} size="sm" type="button" variant="ghost">
        <RotateCcw aria-hidden="true" className="size-4" />
        {label}
      </Button>

      <InvoiceDialog
        description={t("reverseDescription")}
        onClose={() => setOpen(false)}
        open={open}
        title={t("reverseTitle")}
      >
        <form action={formAction} className="space-y-4">
          <input name="locale" type="hidden" value={locale} />
          <input name="paymentId" type="hidden" value={paymentId} />
          {invoiceId ? (
            <input name="invoiceId" type="hidden" value={invoiceId} />
          ) : null}

          {state.status === "error" ? (
            <Alert variant="error">
              {state.errorCode === "validation"
                ? tErrors("validation")
                : tErrors(state.errorCode)}
            </Alert>
          ) : null}

          <Field
            error={
              state.status === "error" && state.fieldErrors?.reason
                ? tValidation(state.fieldErrors.reason)
                : undefined
            }
            id={`reverse-reason-${paymentId}`}
            label={t("reverseReason")}
          >
            <Textarea
              id={`reverse-reason-${paymentId}`}
              maxLength={PAYMENT_REVERSAL_REASON_MAX_LENGTH}
              name="reason"
              placeholder={t("reverseReasonPlaceholder")}
              required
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
            <Button disabled={isPending} type="submit" variant="danger">
              {isPending ? t("reversing") : t("reverseConfirm")}
            </Button>
          </div>
        </form>
      </InvoiceDialog>
    </>
  );
}
