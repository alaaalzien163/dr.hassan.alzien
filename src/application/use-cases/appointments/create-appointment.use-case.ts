import { normalizeOptionalText } from "@/domain/policies/appointment";
import type { AppointmentRepository } from "@/domain/repositories/appointment-repository";
import type { PatientRepository } from "@/domain/repositories/patient-repository";
import type { WorkingHoursRepository } from "@/domain/repositories/working-hours-repository";

import { err, ok, type Result } from "../../result";
import type { AppointmentError } from "../../appointment-error";
import { toAppointmentDataErrorCode } from "../../appointment-error";
import {
  appointmentFormSchema,
  mapAppointmentFieldErrors,
  type AppointmentFormValues,
} from "../../validation/appointment";
import { resolveAppointmentSlot } from "./resolve-appointment-slot";

export class CreateAppointmentUseCase {
  constructor(
    private readonly appointments: AppointmentRepository,
    private readonly patients: PatientRepository,
    private readonly workingHours: WorkingHoursRepository,
  ) {}

  async execute(
    values: AppointmentFormValues,
    options: { timeZone: string },
  ): Promise<Result<string, AppointmentError>> {
    const parsed = appointmentFormSchema.safeParse(values);

    if (!parsed.success) {
      return err({
        type: "validation",
        fieldErrors: mapAppointmentFieldErrors(parsed.error),
      });
    }

    const slot = await resolveAppointmentSlot({
      date: parsed.data.date,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      timeZone: options.timeZone,
      workingHours: this.workingHours,
    });

    if (!slot.ok) {
      return slot;
    }

    try {
      const patient = await this.patients.findById(parsed.data.patientId);

      // Only active patients can receive a new appointment, as enforced by the
      // RPC. Archived patients are never silently treated as active.
      if (!patient || patient.archivedAt !== null) {
        return err({ type: "data", code: "patient_not_found" });
      }

      const overlapping = await this.appointments.hasOverlapping({
        startAt: slot.value.startAt,
        endAt: slot.value.endAt,
      });

      if (overlapping) {
        return err({ type: "data", code: "conflict" });
      }

      const id = await this.appointments.create({
        patientId: parsed.data.patientId,
        startAt: slot.value.startAt,
        endAt: slot.value.endAt,
        reason: normalizeOptionalText(parsed.data.reason),
        notes: normalizeOptionalText(parsed.data.notes),
      });

      return ok(id);
    } catch (error) {
      return err({ type: "data", code: toAppointmentDataErrorCode(error) });
    }
  }
}
