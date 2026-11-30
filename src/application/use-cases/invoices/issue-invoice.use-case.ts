import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import type { IssueInvoiceFormValues } from "../../validation/invoice";
import { parseIssueInvoiceInput } from "./invoice-input";

/**
 * Issues a draft through `issue_invoice`. The invoice number, issue date and
 * due-date validation are produced by the database; the returned text is the
 * number it assigned.
 */
export class IssueInvoiceUseCase {
  constructor(private readonly invoices: InvoiceRepository) {}

  async execute(
    values: IssueInvoiceFormValues,
  ): Promise<Result<string, InvoiceError>> {
    const parsed = parseIssueInvoiceInput(values);

    if (!parsed.ok) {
      return parsed;
    }

    try {
      const detail = await this.invoices.findDetail(parsed.value.invoiceId);

      if (!detail) {
        return err({ type: "data", code: "not_found" });
      }

      if (detail.invoice.status !== "draft") {
        return err({ type: "data", code: "not_draft" });
      }

      if (detail.items.length === 0) {
        return err({ type: "data", code: "invoice_empty" });
      }

      return ok(await this.invoices.issue(parsed.value));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
