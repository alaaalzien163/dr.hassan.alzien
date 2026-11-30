import { PatientDataError } from "@/domain/errors/patient-error";

interface SupabaseLikeError {
  code?: string;
  message?: string;
}

/**
 * Translates PostgREST failures into the patient vocabulary. Only the error
 * code is logged; patient rows and credentials never are.
 */
export function toPatientDataError(
  error: SupabaseLikeError | null,
  context: string,
): PatientDataError {
  if (!error) {
    return new PatientDataError("unexpected");
  }

  console.error(`[${context}] database error`, error.code ?? "unknown");

  if (error.code === "42501") {
    return new PatientDataError("permission");
  }

  if (error.code === "PGRST116") {
    return new PatientDataError("not_found");
  }

  const message = error.message ?? "";

  if (/fetch failed|network|econn|timeout/i.test(message)) {
    return new PatientDataError("network");
  }

  return new PatientDataError("unexpected");
}
