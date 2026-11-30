import {
  allowedStatusTransitions,
  isEditableStatus,
  isValidUuid,
  normalizeOptionalText,
} from "@/domain/policies/appointment";
import type { AppointmentRepository } from "@/domain/repositories/appointment-repository";

import { err, ok, type Result } from "../../result";
import type { AppointmentError } from "../../appointment-error";
import { toAppointmentDataErrorCode } from "../../appointment-error";
import {
  appointmentStatusChangeSchema,
} from "../../validation/appointment";

/** Raw status input; the schema validates it before any transition runs. */
export interface AppointmentStatusChangeInput {
  readonly status: string;
  readonly cancellationReason: string;
}

/**
 * Applies the exact transition rules implemented by `set_appointment_status`:
 * the current status must be scheduled or confirmed, the target must be one of
 * confirmed / completed / cancelled / no_show, and a repeated status is a no-op.
 * A cancellation reason is accepted but is not required by the RPC.
 */
export class ChangeAppointmentStatusUseCase {
  constructor(private readonly appointments: AppointmentRepository) {}

  async execute(
    appointmentId: string,
    values: AppointmentStatusChangeInput,
  ): Promise<Result<string, AppointmentError>> {
    if (!isValidUuid(appointmentId)) {
      return err({ type: "data", code: "not_found" });
    }

    const parsed = appointmentStatusChangeSchema.safeParse(values);

    if (!parsed.success) {
      return err({ type: "data", code: "invalid_status_transition" });
    }

    try {
      const existing = await this.appointments.findById(appointmentId);

      if (!existing) {
        return err({ type: "data", code: "not_found" });
      }

      if (existing.status === parsed.data.status) {
        return ok(appointmentId);
      }

      if (!isEditableStatus(existing.status)) {
        return err({ type: "data", code: "not_editable" });
      }

      if (
        !allowedStatusTransitions(existing.status).includes(parsed.data.status)
      ) {
        return err({ type: "data", code: "invalid_status_transition" });
      }

      const id = await this.appointments.setStatus({
        id: appointmentId,
        status: parsed.data.status,
        cancellationReason:
          parsed.data.status === "cancelled"
            ? normalizeOptionalText(parsed.data.cancellationReason)
            : null,
      });

      return ok(id);
    } catch (error) {
      return err({ type: "data", code: toAppointmentDataErrorCode(error) });
    }
  }
}
