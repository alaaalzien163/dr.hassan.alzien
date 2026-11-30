"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";

import type { Invoice } from "@/domain/entities/invoice";
import { INVOICE_NOTES_MAX_LENGTH } from "@/domain/policies/invoice";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";
import { Textarea } from "@/presentation/components/ui/textarea";

import { initialInvoiceActionState } from "../actions/invoice-action-types";
import { updateDraftInvoiceAction } from "../actions/update-draft-invoice-action";

export function InvoiceMetadataForm({
  locale,
  invoice,
}: {
  locale: Locale;
  invoice: Invoice;
}) {
  const t = useTranslations("Invoices.editor");
  const tErrors = useTranslations("Invoices.errors");
  const tValidation = useTranslations("Invoices.validation");
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    updateDraftInvoiceAction,
    initialInvoiceActionState,
  );

  useEffect(() => {
    if (state.status === "saved") {
      router.refresh();
    }
  }, [state, router]);

  const dueDateError =
    state.status === "error" ? state.fieldErrors?.dueDate : undefined;
  const notesError =
    state.status === "error" ? state.fieldErrors?.notes : undefined;

  return (
    <form action={formAction} className="space-y-4">
      <input name="locale" type="hidden" value={locale} />
      <input name="invoiceId" type="hidden" value={invoice.id} />

      {state.status === "error" ? (
        <Alert variant="error">
          {state.errorCode === "validation"
            ? tErrors("validation")
            : tErrors(state.errorCode)}
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          error={dueDateError ? tValidation(dueDateError) : undefined}
          id="invoice-due-date"
          label={t("dueDate")}
        >
          <Input
            defaultValue={invoice.dueDate ?? ""}
            id="invoice-due-date"
            name="dueDate"
            type="date"
          />
        </Field>
      </div>

      <Field
        error={notesError ? tValidation(notesError) : undefined}
        id="invoice-notes"
        label={t("notes")}
      >
        <Textarea
          defaultValue={invoice.notes ?? ""}
          id="invoice-notes"
          maxLength={INVOICE_NOTES_MAX_LENGTH}
          name="notes"
          placeholder={t("notesPlaceholder")}
        />
      </Field>

      <div className="flex justify-end">
        <Button disabled={isPending} size="sm" type="submit" variant="secondary">
          {isPending ? t("savingDetails") : t("saveDetails")}
        </Button>
      </div>
    </form>
  );
}
