"use server";

import { revalidatePath } from "next/cache";

import { RemovePatientPhotoUseCase } from "@/application/use-cases/patients/remove-patient-photo.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createPatientServices } from "@/presentation/server/patients";

import { readFormString, resolvePatientActionLocale } from "./action-context";
import { toPatientErrorCode } from "./error-mapping";
import type { PatientActionState } from "./patient-action-types";

export async function removePatientPhotoAction(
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
    const result = await new RemovePatientPhotoUseCase(
      services.patients,
      services.photos,
    ).execute(patientId);

    if (!result.ok) {
      return { status: "error", errorCode: toPatientErrorCode(result.error) };
    }

    if (result.value.cleanupFailed) {
      return { status: "photo_removed_cleanup_failed" };
    }
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/patients`);
  revalidatePath(`/${locale}/patients/${patientId}`);
  revalidatePath(`/${locale}/patients/${patientId}/edit`);

  return { status: "photo_removed" };
}
