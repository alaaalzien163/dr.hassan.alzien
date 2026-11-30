import type { Patient } from "@/domain/entities/patient";
import type { PatientDataErrorCode } from "@/domain/errors/patient-error";
import type { PatientRepository } from "@/domain/repositories/patient-repository";

import { err, ok, type Result } from "../../result";
import { toPatientErrorCode } from "../../patient-error";
import {
  mapPatientFieldErrors,
  patientFormSchema,
  patientIdSchema,
  type PatientField,
  type PatientFieldError,
  type PatientFormValues,
} from "../../validation/patient";

import { toPatientInput } from "./create-patient.use-case";

export type UpdatePatientFailure =
  | {
      type: "validation";
      fieldErrors: Partial<Record<PatientField, PatientFieldError>>;
    }
  | { type: "repository"; code: PatientDataErrorCode };

/**
 * Updates only the editable columns. `id`, `created_at`, `archived_at` and the
 * photo path are intentionally absent; archiving and photos have their own
 * use cases.
 */
export class UpdatePatientUseCase {
  constructor(private readonly repository: PatientRepository) {}

  async execute(
    id: string,
    values: PatientFormValues,
  ): Promise<Result<Patient, UpdatePatientFailure>> {
    if (!patientIdSchema.safeParse(id).success) {
      return err({ type: "repository", code: "not_found" });
    }

    const parsed = patientFormSchema.safeParse(values);

    if (!parsed.success) {
      return err({
        type: "validation",
        fieldErrors: mapPatientFieldErrors(parsed.error),
      });
    }

    const input = toPatientInput(parsed.data);

    try {
      const current = await this.repository.findById(id);

      if (!current) {
        return err({ type: "repository", code: "not_found" });
      }

      if (current.archivedAt) {
        return err({ type: "repository", code: "archived" });
      }

      return ok(
        await this.repository.update(id, {
          fullName: input.fullName,
          phone: input.phone,
          email: input.email,
          dateOfBirth: input.dateOfBirth,
          gender: input.gender,
          address: input.address,
          notes: input.notes,
        }),
      );
    } catch (error) {
      return err({ type: "repository", code: toPatientErrorCode(error) });
    }
  }
}
