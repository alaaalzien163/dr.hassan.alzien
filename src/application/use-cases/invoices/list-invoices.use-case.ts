import type {
  InvoiceListQuery,
  InvoiceListResult,
} from "@/domain/entities/invoice";
import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";

export class ListInvoicesUseCase {
  constructor(private readonly invoices: InvoiceRepository) {}

  async execute(
    query: InvoiceListQuery,
  ): Promise<Result<InvoiceListResult, InvoiceError>> {
    try {
      return ok(await this.invoices.list(query));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
