import type { InvoiceDetail } from "@/domain/entities/invoice";
import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import { invoiceIdSchema } from "../../validation/invoice";

export class GetInvoiceDetailUseCase {
  constructor(private readonly invoices: InvoiceRepository) {}

  async execute(
    invoiceId: string,
  ): Promise<Result<InvoiceDetail, InvoiceError>> {
    if (!invoiceIdSchema.safeParse(invoiceId).success) {
      return err({ type: "data", code: "not_found" });
    }

    try {
      const detail = await this.invoices.findDetail(invoiceId);

      if (!detail) {
        return err({ type: "data", code: "not_found" });
      }

      return ok(detail);
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
