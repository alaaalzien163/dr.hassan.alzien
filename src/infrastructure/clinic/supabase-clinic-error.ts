import { ClinicDataError } from "@/domain/errors/clinic-data-error";

interface SupabaseLikeError {
  code?: string;
  message?: string;
}

/**
 * Translates PostgREST/Supabase failures into a small domain vocabulary.
 * Only the error code is logged; row data and credentials never are.
 */
export function toClinicDataError(
  error: SupabaseLikeError | null,
  context: string,
): ClinicDataError {
  if (!error) {
    return new ClinicDataError("unexpected");
  }

  console.error(`[${context}] database error`, error.code ?? "unknown");

  if (error.code === "42501") {
    return new ClinicDataError("permission");
  }

  if (error.code === "PGRST116") {
    return new ClinicDataError("not_found");
  }

  if (error.code === "23P01") {
    return new ClinicDataError("overlap");
  }

  if (error.code === "23505") {
    return new ClinicDataError("conflict");
  }

  const message = error.message ?? "";

  if (/overlap|overlapping|conflict|exclusion|تعارض|يتعارض/i.test(message)) {
    return new ClinicDataError("overlap");
  }

  if (/fetch failed|network|econn/i.test(message)) {
    return new ClinicDataError("network");
  }

  return new ClinicDataError("unexpected");
}
