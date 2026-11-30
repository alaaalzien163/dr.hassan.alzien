"use server";

import { revalidatePath } from "next/cache";

import { RestorePatientUseCase } from "@/application/use-cases/patients/restore-patient.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createPatientServices } from "@/presentation/server/patients";

import { readFormString, resolvePatientActionLocale } from "./action-context";
import { toPatientErrorCode } from "./error-mapping";
import type { PatientActionState } from "./patient-action-types";

export async function restorePatientAction(
  _previousState: PatientActionState,
  formData: FormData,
): Promise<PatientActionState> {
  const locale = await resolvePatientActionLocale(formData);
  const patientId = readFormString(formData, "patientId");

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const services = await createPatientServices();
    const result = await new RestorePatientUseCase(
      services.patients,
    ).execute(patientId);

    if (!result.ok) {
      return { status: "error", errorCode: toPatientErrorCode(result.error) };
    }
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/patients`);
  revalidatePath(`/${locale}/patients/${patientId}`);

  return { status: "restored" };
}
