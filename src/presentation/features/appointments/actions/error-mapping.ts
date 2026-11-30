import type { AppointmentError } from "@/application/appointment-error";

import type { AppointmentActionState } from "./appointment-action-types";

/** Maps an application failure to a state the form can render. */
export function toAppointmentErrorState(
  error: AppointmentError,
): AppointmentActionState {
  if (error.type === "validation") {
    return {
      status: "error",
      errorCode: "validation",
      fieldErrors: error.fieldErrors,
    };
  }

  if (error.type === "invalid_local_time") {
    return { status: "error", errorCode: "invalid_local_time" };
  }

  return { status: "error", errorCode: error.code };
}
