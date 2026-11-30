import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import type { VoidInvoiceFormValues } from "../../validation/invoice";
import { parseVoidInvoiceInput } from "./invoice-input";

/**
 * Voids an invoice through `void_invoice`. Nothing is deleted, and the
 * database refuses while a posted payment still exists.
 */
export class VoidInvoiceUseCase {
  constructor(private readonly invoices: InvoiceRepository) {}

  async execute(
    values: VoidInvoiceFormValues,
  ): Promise<Result<string, InvoiceError>> {
    const parsed = parseVoidInvoiceInput(values);

    if (!parsed.ok) {
      return parsed;
    }

    try {
      const detail = await this.invoices.findDetail(parsed.value.invoiceId);

      if (!detail) {
        return err({ type: "data", code: "not_found" });
      }

      if (detail.invoice.status === "void") {
        return err({ type: "data", code: "already_void" });
      }

      if (detail.balance.paidMinor > 0) {
        return err({ type: "data", code: "has_posted_payments" });
      }

      return ok(await this.invoices.void(parsed.value));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
