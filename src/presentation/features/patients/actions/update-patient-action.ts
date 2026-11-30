"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { UpdatePatientUseCase } from "@/application/use-cases/patients/update-patient.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createPatientServices } from "@/presentation/server/patients";

import {
  readFormString,
  readPatientFormValues,
  resolvePatientActionLocale,
} from "./action-context";
import { toPatientErrorCode } from "./error-mapping";
import type { PatientActionState } from "./patient-action-types";
import {
  uploadPatientPhotoFromForm,
  type PatientPhotoFormError,
} from "./photo-upload";

export async function updatePatientAction(
  _previousState: PatientActionState,
  formData: FormData,
): Promise<PatientActionState> {
  const locale = await resolvePatientActionLocale(formData);
  const patientId = readFormString(formData, "patientId");

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  let photoError: PatientPhotoFormError | null;

  try {
    const services = await createPatientServices();
    const result = await new UpdatePatientUseCase(
      services.patients,
    ).execute(patientId, readPatientFormValues(formData));

    if (!result.ok) {
      return result.error.type === "validation"
        ? {
            status: "error",
            errorCode: "validation",
            fieldErrors: result.error.fieldErrors,
          }
        : {
            status: "error",
            errorCode: toPatientErrorCode(result.error.code),
          };
    }

    photoError = await uploadPatientPhotoFromForm({
      formData,
      patientId,
      patients: services.patients,
      photos: services.photos,
    });
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/patients`);
  revalidatePath(`/${locale}/patients/${patientId}`);

  redirect(
    `/${locale}/patients/${patientId}${photoError ? `?photo=${photoError}` : ""}`,
  );
}
