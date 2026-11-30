import type {
  AppointmentFieldErrors,
} from "@/application/validation/appointment";
import type { AppointmentDataErrorCode } from "@/domain/errors/appointment-error";

export type AppointmentActionErrorCode =
  | AppointmentDataErrorCode
  | "configuration"
  | "time_zone_missing"
  | "validation"
  | "invalid_local_time";

export type AppointmentActionState =
  | { status: "idle" }
  | {
      status: "error";
      errorCode: AppointmentActionErrorCode;
      fieldErrors?: AppointmentFieldErrors;
    }
  | { status: "created" }
  | { status: "updated" }
  | { status: "status_changed" };

export const initialAppointmentActionState: AppointmentActionState = {
  status: "idle",
};

export type AppointmentPatientSearchState =
  | { status: "idle" }
  | {
      status: "ok";
      patients: readonly {
        id: string;
        fullName: string;
        phone: string;
        email: string | null;
      }[];
    }
  | { status: "error" };
