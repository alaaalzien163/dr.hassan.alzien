import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import type { SetInvoiceDiscountFormValues } from "../../validation/invoice";
import { parseSetInvoiceDiscountInput } from "./invoice-input";

export class SetInvoiceDiscountUseCase {
  constructor(private readonly invoices: InvoiceRepository) {}

  async execute(
    values: SetInvoiceDiscountFormValues,
  ): Promise<Result<string, InvoiceError>> {
    const parsed = parseSetInvoiceDiscountInput(values);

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

      if (parsed.value.discountMinor > invoice.subtotalMinor) {
        return err({
          type: "validation",
          fieldErrors: { discountAmount: "discount_too_large" },
        });
      }

      return ok(await this.invoices.setDiscount(parsed.value));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
