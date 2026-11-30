import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";
import type { PaymentRepository } from "@/domain/repositories/payment-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import type { RecordCashPaymentFormValues } from "../../validation/invoice";
import { parseRecordCashPaymentInput } from "./invoice-input";

/**
 * Records a cash payment through `record_cash_payment`.
 *
 * The amount is validated against the balance the database reports, but the
 * RPC remains the authority: it re-checks the issued status and rejects any
 * overpayment, so a stale balance can never create a duplicate overpayment.
 */
export class RecordCashPaymentUseCase {
  constructor(
    private readonly invoices: InvoiceRepository,
    private readonly payments: PaymentRepository,
  ) {}

  async execute(
    values: RecordCashPaymentFormValues,
  ): Promise<Result<string, InvoiceError>> {
    const parsed = parseRecordCashPaymentInput(values);

    if (!parsed.ok) {
      return parsed;
    }

    try {
      const detail = await this.invoices.findDetail(parsed.value.invoiceId);

      if (!detail) {
        return err({ type: "data", code: "not_found" });
      }

      if (detail.invoice.status !== "issued") {
        return err({ type: "data", code: "not_issued" });
      }

      if (parsed.value.amountMinor > detail.balance.remainingMinor) {
        return err({
          type: "validation",
          fieldErrors: { amount: "payment_too_large" },
        });
      }

      return ok(await this.payments.recordCash(parsed.value));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
