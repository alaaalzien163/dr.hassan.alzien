import { ClinicDataError } from "@/domain/errors/clinic-data-error";

export function toClinicErrorCode(error: unknown) {
  return error instanceof ClinicDataError ? error.code : "unexpected";
}
