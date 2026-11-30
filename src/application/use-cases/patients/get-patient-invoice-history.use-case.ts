import type { PatientInvoice } from "@/domain/entities/patient";
import type { PatientDataErrorCode } from "@/domain/errors/patient-error";
import type { PatientRepository } from "@/domain/repositories/patient-repository";

import { err, ok, type Result } from "../../result";
import { toPatientErrorCode } from "../../patient-error";
import { patientIdSchema } from "../../validation/patient";

import { PATIENT_HISTORY_LIMIT } from "./get-patient-appointment-history.use-case";

export class GetPatientInvoiceHistoryUseCase {
  constructor(private readonly repository: PatientRepository) {}

  async execute(
    patientId: string,
  ): Promise<Result<PatientInvoice[], PatientDataErrorCode>> {
    if (!patientIdSchema.safeParse(patientId).success) {
      return err("not_found");
    }

    try {
      return ok(
        await this.repository.listInvoices(patientId, PATIENT_HISTORY_LIMIT),
      );
    } catch (error) {
      return err(toPatientErrorCode(error));
    }
  }
}
