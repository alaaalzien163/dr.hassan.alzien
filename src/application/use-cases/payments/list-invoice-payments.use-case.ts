import type { Payment } from "@/domain/entities/payment";
import type { PaymentRepository } from "@/domain/repositories/payment-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import { invoiceIdSchema } from "../../validation/invoice";

/** Payments shown on one invoice; history is retained after reversal. */
export class ListInvoicePaymentsUseCase {
  constructor(private readonly payments: PaymentRepository) {}

  async execute(
    invoiceId: string,
  ): Promise<Result<Payment[], InvoiceError>> {
    if (!invoiceIdSchema.safeParse(invoiceId).success) {
      return err({ type: "data", code: "not_found" });
    }

    try {
      return ok(await this.payments.listByInvoice(invoiceId));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
