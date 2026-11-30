import type { PaymentRepository } from "@/domain/repositories/payment-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import type { ReversePaymentFormValues } from "../../validation/invoice";
import { parseReversePaymentInput } from "../invoices/invoice-input";

/** Reverses a posted cash payment; the row is kept for the audit trail. */
export class ReversePaymentUseCase {
  constructor(private readonly payments: PaymentRepository) {}

  async execute(
    values: ReversePaymentFormValues,
  ): Promise<Result<string, InvoiceError>> {
    const parsed = parseReversePaymentInput(values);

    if (!parsed.ok) {
      return parsed;
    }

    try {
      const payment = await this.payments.findById(parsed.value.paymentId);

      if (!payment) {
        return err({ type: "data", code: "not_found" });
      }

      if (payment.status === "reversed") {
        return err({ type: "data", code: "already_reversed" });
      }

      return ok(await this.payments.reverse(parsed.value));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
