"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { CreateAppointmentUseCase } from "@/application/use-cases/appointments/create-appointment.use-case";
import { GetClinicSettingsSnapshotUseCase } from "@/application/use-cases/dashboard/get-clinic-settings-snapshot.use-case";
import { isValidTimeZone } from "@/domain/policies/clinic-settings";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createAppointmentServices } from "@/presentation/server/appointments";

import {
  readAppointmentFormValues,
  resolveAppointmentActionLocale,
} from "./action-context";
import type { AppointmentActionState } from "./appointment-action-types";
import { toAppointmentErrorState } from "./error-mapping";

export async function createAppointmentAction(
  _previousState: AppointmentActionState,
  formData: FormData,
): Promise<AppointmentActionState> {
  const locale = await resolveAppointmentActionLocale(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  let appointmentId: string;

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

    const result = await new CreateAppointmentUseCase(
      services.appointments,
      services.patients,
      services.workingHours,
    ).execute(readAppointmentFormValues(formData), { timeZone });

    if (!result.ok) {
      return toAppointmentErrorState(result.error);
    }

    appointmentId = result.value;
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/appointments`);
  revalidatePath(`/${locale}/dashboard`);

  redirect(`/${locale}/appointments/${appointmentId}`);
}
