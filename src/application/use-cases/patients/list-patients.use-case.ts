import type { PatientListResult, PatientStatus } from "@/domain/entities/patient";
import type { PatientDataErrorCode } from "@/domain/errors/patient-error";
import type { PatientRepository } from "@/domain/repositories/patient-repository";
import { sanitizePatientSearch } from "@/domain/policies/patient";

import { err, ok, type Result } from "../../result";
import { toPatientErrorCode } from "../../patient-error";
import { PATIENT_MAX_PAGE, PATIENT_PAGE_SIZE } from "../../validation/patient";

function normalizePage(page: number): number {
  if (!Number.isFinite(page)) {
    return 1;
  }

  return Math.min(Math.max(Math.trunc(page), 1), PATIENT_MAX_PAGE);
}

export interface ListPatientsInput {
  readonly search: string | null;
  readonly status: PatientStatus;
  readonly page: number;
  readonly pageSize?: number;
}

/** Server-side list + search. Filtering always happens in PostgreSQL. */
export class ListPatientsUseCase {
  constructor(private readonly repository: PatientRepository) {}

  async execute(
    input: ListPatientsInput,
  ): Promise<Result<PatientListResult, PatientDataErrorCode>> {
    const search = input.search ? sanitizePatientSearch(input.search) : "";

    try {
      return ok(
        await this.repository.list({
          search: search.length > 0 ? search : null,
          status: input.status,
          page: normalizePage(input.page),
          pageSize: input.pageSize ?? PATIENT_PAGE_SIZE,
        }),
      );
    } catch (error) {
      return err(toPatientErrorCode(error));
    }
  }
}
