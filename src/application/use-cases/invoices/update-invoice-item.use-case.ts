import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import type { UpdateInvoiceItemFormValues } from "../../validation/invoice";
import { parseUpdateInvoiceItemInput } from "./invoice-input";

export class UpdateInvoiceItemUseCase {
  constructor(private readonly invoices: InvoiceRepository) {}

  async execute(
    values: UpdateInvoiceItemFormValues,
  ): Promise<Result<string, InvoiceError>> {
    const parsed = parseUpdateInvoiceItemInput(values);

    if (!parsed.ok) {
      return parsed;
    }

    try {
      const invoice = await this.invoices.findById(parsed.value.invoiceId);

      if (!invoice) {
        return err({ type: "data", code: "not_found" });
      }

      if (invoice.status !== "draft") {
        return err({ type: "data", code: "not_draft" });
      }

      return ok(await this.invoices.updateItem(parsed.value.item));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
