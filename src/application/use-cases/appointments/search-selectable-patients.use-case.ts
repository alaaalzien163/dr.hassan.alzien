import type { SelectablePatient } from "@/domain/entities/appointment";
import { sanitizePatientSearch } from "@/domain/policies/patient";
import type { PatientRepository } from "@/domain/repositories/patient-repository";

import { err, ok, type Result } from "../../result";
import type { AppointmentError } from "../../appointment-error";
import { toAppointmentDataErrorCode } from "../../appointment-error";

/** At most eight active patients per search, never the whole table. */
export const SELECTABLE_PATIENT_LIMIT = 8;

export class SearchSelectablePatientsUseCase {
  constructor(private readonly patients: PatientRepository) {}

  async execute(
    term: string,
  ): Promise<Result<SelectablePatient[], AppointmentError>> {
    const search = sanitizePatientSearch(term);

    // An empty term returns nothing instead of exposing the patient list.
    if (search.length === 0) {
      return ok([]);
    }

    try {
      const result = await this.patients.list({
        search,
        status: "active",
        page: 1,
        pageSize: SELECTABLE_PATIENT_LIMIT,
      });

      return ok(
        result.items.map((item) => ({
          id: item.id,
          fullName: item.fullName,
          phone: item.phone,
          email: item.email,
        })),
      );
    } catch (error) {
      return err({ type: "data", code: toAppointmentDataErrorCode(error) });
    }
  }
}
