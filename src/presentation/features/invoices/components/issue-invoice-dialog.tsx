"use client";

import { FileCheck2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import type { InvoiceDetail } from "@/domain/entities/invoice";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";

import { initialInvoiceActionState } from "../actions/invoice-action-types";
import type { InvoiceActionState } from "../actions/invoice-action-types";
import { issueInvoiceAction } from "../actions/issue-invoice-action";
import { formatInvoiceMoney } from "../lib/format";
import { InvoiceDialog } from "./invoice-dialog";

/**
 * Explicit review step before `issue_invoice`. The final number is assigned by
 * the database, so this screen only confirms the stored values.
 */
export function IssueInvoiceDialog({
  locale,
  detail,
  defaultCurrencyCode,
}: {
  locale: Locale;
  detail: InvoiceDetail;
  defaultCurrencyCode: string | null;
}) {
  const t = useTranslations("Invoices.editor");
  const tErrors = useTranslations("Invoices.errors");
  const tValidation = useTranslations("Invoices.validation");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(
    async (previous: InvoiceActionState, formData: FormData) => {
      const next = await issueInvoiceAction(previous, formData);

      if (next.status === "saved") {
        setOpen(false);
        router.refresh();
      }

      return next;
    },
    initialInvoiceActionState,
  );

  const currency = detail.invoice.currencyCode ?? defaultCurrencyCode;
  const money = (value: number) =>
    formatInvoiceMoney(value, locale, currency);

  return (
    <>
      <Button onClick={() => setOpen(true)} type="button">
        <FileCheck2 aria-hidden="true" className="size-4" />
        {t("issue")}
      </Button>

      <InvoiceDialog
        description={t("issueDescription")}
        onClose={() => setOpen(false)}
        open={open}
        title={t("issueTitle")}
      >
        <form action={formAction} className="space-y-4">
          <input name="locale" type="hidden" value={locale} />
          <input name="invoiceId" type="hidden" value={detail.invoice.id} />

          {state.status === "error" ? (
            <Alert variant="error">
              {state.errorCode === "validation"
                ? tErrors("validation")
                : tErrors(state.errorCode)}
            </Alert>
          ) : null}

          <dl className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">{t("itemsTitle")}</dt>
              <dd className="font-semibold text-slate-900">
                {detail.items.length}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">{t("subtotal")}</dt>
              <dd className="font-semibold text-slate-900">
                {money(detail.invoice.subtotalMinor)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">{t("discount")}</dt>
              <dd className="font-semibold text-slate-900">
                {money(detail.invoice.discountMinor)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-2.5">
              <dt className="font-bold text-slate-900">{t("total")}</dt>
              <dd className="font-bold text-slate-900">
                {money(detail.invoice.totalMinor)}
              </dd>
            </div>
          </dl>

          <Field
            error={
              state.status === "error" && state.fieldErrors?.dueDate
                ? tValidation(state.fieldErrors.dueDate)
                : undefined
            }
            id="issue-due-date"
            label={t("issueDueDate")}
          >
            <Input
              defaultValue={detail.invoice.dueDate ?? ""}
              id="issue-due-date"
              name="dueDate"
              type="date"
            />
          </Field>

          <Alert variant="warning">{t("issueNumberNote")}</Alert>

          <div className="flex justify-end gap-2">
            <Button
              onClick={() => setOpen(false)}
              type="button"
              variant="secondary"
            >
              {t("issueCancel")}
            </Button>
            <Button disabled={isPending || detail.items.length === 0} type="submit">
              {isPending ? t("issuing") : t("issueConfirm")}
            </Button>
          </div>
        </form>
      </InvoiceDialog>
    </>
  );
}
