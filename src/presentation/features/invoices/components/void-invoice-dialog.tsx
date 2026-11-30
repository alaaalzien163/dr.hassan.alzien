"use client";

import { Ban } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import { INVOICE_VOID_REASON_MAX_LENGTH } from "@/domain/policies/invoice";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Textarea } from "@/presentation/components/ui/textarea";

import { initialInvoiceActionState } from "../actions/invoice-action-types";
import type { InvoiceActionState } from "../actions/invoice-action-types";
import { voidInvoiceAction } from "../actions/void-invoice-action";
import { InvoiceDialog } from "./invoice-dialog";

export function VoidInvoiceDialog({
  locale,
  invoiceId,
  blocked,
}: {
  locale: Locale;
  invoiceId: string;
  blocked: boolean;
}) {
  const t = useTranslations("Invoices.editor");
  const tErrors = useTranslations("Invoices.errors");
  const tValidation = useTranslations("Invoices.validation");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(
    async (previous: InvoiceActionState, formData: FormData) => {
      const next = await voidInvoiceAction(previous, formData);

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
      <Button
        disabled={blocked}
        onClick={() => setOpen(true)}
        title={blocked ? t("voidBlockedPaid") : undefined}
        type="button"
        variant="danger"
      >
        <Ban aria-hidden="true" className="size-4" />
        {t("void")}
      </Button>

      <InvoiceDialog
        description={t("voidDescription")}
        onClose={() => setOpen(false)}
        open={open}
        title={t("voidTitle")}
      >
        <form action={formAction} className="space-y-4">
          <input name="locale" type="hidden" value={locale} />
          <input name="invoiceId" type="hidden" value={invoiceId} />

          {blocked ? (
            <Alert variant="warning">{t("voidBlockedPaid")}</Alert>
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
            id="void-reason"
            label={t("voidReason")}
          >
            <Textarea
              id="void-reason"
              maxLength={INVOICE_VOID_REASON_MAX_LENGTH}
              name="reason"
              placeholder={t("voidReasonPlaceholder")}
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
            <Button disabled={isPending || blocked} type="submit" variant="danger">
              {isPending ? t("voiding") : t("voidConfirm")}
            </Button>
          </div>
        </form>
      </InvoiceDialog>
    </>
  );
}
