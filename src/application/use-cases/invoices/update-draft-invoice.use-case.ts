import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import { invoiceIdSchema, type UpdateDraftInvoiceFormValues } from "../../validation/invoice";
import { parseUpdateDraftInvoiceInput } from "./invoice-input";

export class UpdateDraftInvoiceUseCase {
  constructor(private readonly invoices: InvoiceRepository) {}

  async execute(
    invoiceId: string,
    values: UpdateDraftInvoiceFormValues,
  ): Promise<Result<string, InvoiceError>> {
    if (!invoiceIdSchema.safeParse(invoiceId).success) {
      return err({ type: "data", code: "not_found" });
    }

    const input = parseUpdateDraftInvoiceInput(invoiceId, values);

    if (!input.ok) {
      return input;
    }

    try {
      const invoice = await this.invoices.findById(invoiceId);

      if (!invoice) {
        return err({ type: "data", code: "not_found" });
      }

      if (invoice.status !== "draft") {
        return err({ type: "data", code: "not_draft" });
      }

      return ok(await this.invoices.updateDraft(input.value));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
