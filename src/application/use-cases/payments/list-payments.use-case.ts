import type {
  PaymentListQuery,
  PaymentListResult,
} from "@/domain/entities/payment";
import type { PaymentRepository } from "@/domain/repositories/payment-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";

export class ListPaymentsUseCase {
  constructor(private readonly payments: PaymentRepository) {}

  async execute(
    query: PaymentListQuery,
  ): Promise<Result<PaymentListResult, InvoiceError>> {
    try {
      return ok(await this.payments.list(query));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
