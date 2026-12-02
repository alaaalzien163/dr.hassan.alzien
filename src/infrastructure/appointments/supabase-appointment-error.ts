import { AppointmentDataError } from "@/domain/errors/appointment-error";

interface SupabaseLikeError {
  code?: string;
  message?: string;
}

/**
 * Translates PostgREST and RPC failures into the appointment vocabulary.
 *
 * Codes come from the verified SQL definitions:
 * - `42501` inactive dentist / missing EXECUTE
 * - `P0002` appointment or patient not found (RAISE ... ERRCODE = 'P0002')
 * - `55000` status is final, so the record cannot be edited
 * - `22023` unsupported status transition, or the kept non-hours assertion
 *   check (invalid clinic time zone / appointment crossing local midnight)
 * - `22007` assertion ordering check (end_at <= start_at)
 * - `23P01` exclusion violation from `appointments_no_overlap`
 * - `23514` CHECK `appointments_valid_time` (end_at > start_at)
 * - `23503` foreign key to patients
 * - `P0001` assertion raised without an explicit code; kept as a generic
 *   fallback so an unexpected database rejection is still translated.
 *
 * Only the error code is logged; patient rows and credentials never are.
 */
export function toAppointmentDataError(
  error: SupabaseLikeError | null,
  context: string,
): AppointmentDataError {
  if (!error) {
    return new AppointmentDataError("unexpected");
  }

  console.error(`[${context}] database error`, error.code ?? "unknown");

  switch (error.code) {
    case "42501":
      return new AppointmentDataError("permission");
    case "P0002":
      return new AppointmentDataError("not_found");
    case "55000":
      return new AppointmentDataError("not_editable");
    case "22023":
      return new AppointmentDataError("invalid_status_transition");
    case "22007":
      return new AppointmentDataError("invalid_time_range");
    case "23P01":
      return new AppointmentDataError("conflict");
    case "23514":
      return new AppointmentDataError("invalid_time_range");
    case "23503":
      return new AppointmentDataError("patient_not_found");
    case "P0001":
      return new AppointmentDataError("rules_rejected");
    default:
      break;
  }

  const message = error.message ?? "";

  if (/fetch failed|network|econn|timeout/i.test(message)) {
    return new AppointmentDataError("network");
  }

  return new AppointmentDataError("unexpected");
}

/** `create_appointment` only raises `P0002` for the patient lookup. */
export function toCreateAppointmentError(
  error: SupabaseLikeError | null,
  context: string,
): AppointmentDataError {
  const translated = toAppointmentDataError(error, context);

  return translated.code === "not_found"
    ? new AppointmentDataError("patient_not_found")
    : translated;
}

/**
 * `update_appointment` raises `P0002` for a missing appointment and for a
 * missing or archived patient, so the code cannot be split safely.
 */
export function toUpdateAppointmentError(
  error: SupabaseLikeError | null,
  context: string,
): AppointmentDataError {
  const translated = toAppointmentDataError(error, context);

  return translated.code === "not_found"
    ? new AppointmentDataError("not_available")
    : translated;
}
