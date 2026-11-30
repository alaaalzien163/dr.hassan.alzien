import type {
  AppointmentListQuery,
  AppointmentListResult,
} from "@/domain/entities/appointment";
import { sanitizePatientSearch } from "@/domain/policies/patient";
import type { AppointmentRepository } from "@/domain/repositories/appointment-repository";

import { err, ok, type Result } from "../../result";
import type { AppointmentError } from "../../appointment-error";
import { toAppointmentDataErrorCode } from "../../appointment-error";
import {
  APPOINTMENT_MAX_PAGE,
  APPOINTMENT_PAGE_SIZE,
} from "../../validation/appointment";

export interface ListAppointmentsInput {
  readonly from: string | null;
  readonly to: string | null;
  readonly status: AppointmentListQuery["status"];
  readonly patientSearch: string | null;
  readonly page: number;
  readonly pageSize?: number;
}

export class ListAppointmentsUseCase {
  constructor(private readonly appointments: AppointmentRepository) {}

  async execute(
    input: ListAppointmentsInput,
  ): Promise<Result<AppointmentListResult, AppointmentError>> {
    const search = input.patientSearch
      ? sanitizePatientSearch(input.patientSearch)
      : "";
    const page = Number.isFinite(input.page)
      ? Math.min(Math.max(Math.trunc(input.page), 1), APPOINTMENT_MAX_PAGE)
      : 1;

    try {
      const result = await this.appointments.list({
        from: input.from,
        to: input.to,
        status: input.status,
        patientSearch: search.length > 0 ? search : null,
        page,
        pageSize: input.pageSize ?? APPOINTMENT_PAGE_SIZE,
      });

      return ok(result);
    } catch (error) {
      return err({ type: "data", code: toAppointmentDataErrorCode(error) });
    }
  }
}
