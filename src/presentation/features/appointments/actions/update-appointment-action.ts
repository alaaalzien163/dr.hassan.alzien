"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { UpdateAppointmentUseCase } from "@/application/use-cases/appointments/update-appointment.use-case";
import { GetClinicSettingsSnapshotUseCase } from "@/application/use-cases/dashboard/get-clinic-settings-snapshot.use-case";
import { isValidTimeZone } from "@/domain/policies/clinic-settings";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createAppointmentServices } from "@/presentation/server/appointments";

import {
  readAppointmentFormValues,
  readFormString,
  resolveAppointmentActionLocale,
} from "./action-context";
import type { AppointmentActionState } from "./appointment-action-types";
import { toAppointmentErrorState } from "./error-mapping";

export async function updateAppointmentAction(
  _previousState: AppointmentActionState,
  formData: FormData,
): Promise<AppointmentActionState> {
  const locale = await resolveAppointmentActionLocale(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  const appointmentId = readFormString(formData, "appointmentId");

  try {
    const services = await createAppointmentServices();
    const settingsResult = await new GetClinicSettingsSnapshotUseCase(
      services.settings,
    ).execute();
    const timeZone = settingsResult.ok
      ? (settingsResult.value?.timeZone ?? null)
      : null;

    if (!timeZone || !isValidTimeZone(timeZone)) {
      return { status: "error", errorCode: "time_zone_missing" };
    }

    const result = await new UpdateAppointmentUseCase(
      services.appointments,
      services.patients,
      services.workingHours,
    ).execute(appointmentId, readAppointmentFormValues(formData), {
      timeZone,
    });

    if (!result.ok) {
      return toAppointmentErrorState(result.error);
    }
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/appointments`);
  revalidatePath(`/${locale}/appointments/${appointmentId}`);
  revalidatePath(`/${locale}/dashboard`);

  redirect(`/${locale}/appointments/${appointmentId}`);
}
