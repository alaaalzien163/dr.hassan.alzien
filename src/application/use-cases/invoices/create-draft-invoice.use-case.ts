import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import { parseCreateDraftInvoiceInput } from "./invoice-input";
import type { CreateDraftInvoiceFormValues } from "../../validation/invoice";

/**
 * Creates a draft through `create_draft_invoice`. Totals, currency and dates
 * are assigned by the database; only the patient link and optional metadata
 * are supplied here.
 */
export class CreateDraftInvoiceUseCase {
  constructor(private readonly invoices: InvoiceRepository) {}

  async execute(
    values: CreateDraftInvoiceFormValues,
  ): Promise<Result<string, InvoiceError>> {
    const input = parseCreateDraftInvoiceInput(values);

    if (!input.ok) {
      return input;
    }

    try {
      return ok(await this.invoices.createDraft(input.value));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
