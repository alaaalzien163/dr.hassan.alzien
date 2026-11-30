import type { Patient, PatientGender, PatientInput } from "@/domain/entities/patient";
import type { PatientDataErrorCode } from "@/domain/errors/patient-error";
import type { PatientRepository } from "@/domain/repositories/patient-repository";

import { err, ok, type Result } from "../../result";
import { toPatientErrorCode } from "../../patient-error";
import {
  mapPatientFieldErrors,
  patientFormSchema,
  type PatientField,
  type PatientFieldError,
  type PatientFormValues,
} from "../../validation/patient";

export type CreatePatientFailure =
  | {
      type: "validation";
      fieldErrors: Partial<Record<PatientField, PatientFieldError>>;
    }
  | { type: "repository"; code: PatientDataErrorCode };

function emptyToNull(value: string): string | null {
  return value === "" ? null : value;
}

export function toPatientInput(values: {
  fullName: string;
  phone: string;
  email: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  notes: string;
}): PatientInput {
  return {
    fullName: values.fullName,
    phone: values.phone,
    email: emptyToNull(values.email),
    dateOfBirth: emptyToNull(values.dateOfBirth),
    gender: emptyToNull(values.gender) as PatientGender | null,
    address: emptyToNull(values.address),
    notes: emptyToNull(values.notes),
  };
}

export class CreatePatientUseCase {
  constructor(private readonly repository: PatientRepository) {}

  async execute(
    values: PatientFormValues,
  ): Promise<Result<Patient, CreatePatientFailure>> {
    const parsed = patientFormSchema.safeParse(values);

    if (!parsed.success) {
      return err({
        type: "validation",
        fieldErrors: mapPatientFieldErrors(parsed.error),
      });
    }

    try {
      return ok(await this.repository.create(toPatientInput(parsed.data)));
    } catch (error) {
      return err({ type: "repository", code: toPatientErrorCode(error) });
    }
  }
}
