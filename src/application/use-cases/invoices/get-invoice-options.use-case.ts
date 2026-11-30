import type {
  InvoiceAppointmentOption,
  InvoiceServiceOption,
} from "@/domain/entities/invoice";
import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import { toInvoiceDataErrorCode } from "../../invoice-error";
import { invoiceIdSchema } from "../../validation/invoice";

/** Active catalog services for the add-item picker, never archived ones. */
export class ListInvoiceServiceOptionsUseCase {
  constructor(private readonly invoices: InvoiceRepository) {}

  async execute(): Promise<Result<InvoiceServiceOption[], InvoiceError>> {
    try {
      return ok(await this.invoices.listActiveServiceOptions());
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}

/** Recent appointments for one patient, used only to link a draft invoice. */
export class ListPatientAppointmentOptionsUseCase {
  constructor(private readonly invoices: InvoiceRepository) {}

  async execute(
    patientId: string,
  ): Promise<Result<InvoiceAppointmentOption[], InvoiceError>> {
    if (!invoiceIdSchema.safeParse(patientId).success) {
      return err({ type: "data", code: "patient_not_found" });
    }

    try {
      return ok(await this.invoices.listPatientAppointmentOptions(patientId));
    } catch (error) {
      return err({ type: "data", code: toInvoiceDataErrorCode(error) });
    }
  }
}
