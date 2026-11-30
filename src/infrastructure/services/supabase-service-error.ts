import { ServiceDataError } from "@/domain/errors/service-error";

interface SupabaseLikeError {
  code?: string;
  message?: string;
}

/**
 * Translates PostgREST failures into the service catalog vocabulary. Only the
 * error code is logged; rows and credentials never are.
 */
export function toServiceDataError(
  error: SupabaseLikeError | null,
  context: string,
): ServiceDataError {
  if (!error) {
    return new ServiceDataError("unexpected");
  }

  console.error(`[${context}] database error`, error.code ?? "unknown");

  if (error.code === "42501") {
    return new ServiceDataError("permission");
  }

  if (error.code === "PGRST116") {
    return new ServiceDataError("not_found");
  }

  // Check violations (blank name, negative price, bad image path), invalid
  // numeric input, and numeric overflow all mean the payload was rejected.
  if (
    error.code === "23514" ||
    error.code === "22P02" ||
    error.code === "22003"
  ) {
    return new ServiceDataError("invalid_data");
  }

  const message = error.message ?? "";

  if (/fetch failed|network|econn|timeout/i.test(message)) {
    return new ServiceDataError("network");
  }

  return new ServiceDataError("unexpected");
}
