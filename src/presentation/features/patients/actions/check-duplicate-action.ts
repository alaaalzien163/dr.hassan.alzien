"use server";

import { CheckPossibleDuplicatePatientUseCase } from "@/application/use-cases/patients/check-possible-duplicate-patient.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createPatientServices } from "@/presentation/server/patients";

import { resolvePatientLocale } from "./action-context";
import type { PatientDuplicateCheckState } from "./patient-action-types";

/**
 * Duplicate detection is advisory only: it never blocks the form and never
 * merges records. The caller may always continue with creation.
 */
export async function checkPatientDuplicateAction(input: {
  locale: string;
  fullName: string;
  phone: string;
  excludeId?: string;
}): Promise<PatientDuplicateCheckState> {
  await resolvePatientLocale(input.locale);

  if (!readSupabaseEnv()) {
    return { status: "error" };
  }

  try {
    const services = await createPatientServices();
    const result = await new CheckPossibleDuplicatePatientUseCase(
      services.patients,
    ).execute({
      fullName: input.fullName,
      phone: input.phone,
      excludeId: input.excludeId,
    });

    if (!result.ok) {
      return { status: "error" };
    }

    if (result.value.length === 0) {
      return { status: "clear" };
    }

    return {
      status: "warning",
      candidates: result.value.map((candidate) => ({
        id: candidate.id,
        fullName: candidate.fullName,
        phone: candidate.phone,
        archived: Boolean(candidate.archivedAt),
        match: candidate.match,
      })),
    };
  } catch {
    return { status: "error" };
  }
}
