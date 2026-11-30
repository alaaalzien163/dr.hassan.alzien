import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import type { RemoveInvoiceItemFormValues } from "../../validation/invoice";
import { parseRemoveInvoiceItemInput } from "./invoice-input";

export class RemoveInvoiceItemUseCase {
  constructor(private readonly invoices: InvoiceRepository) {}

  async execute(
    values: RemoveInvoiceItemFormValues,
  ): Promise<Result<string, InvoiceError>> {
    const parsed = parseRemoveInvoiceItemInput(values);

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

      return ok(await this.invoices.removeItem(parsed.value.itemId));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
