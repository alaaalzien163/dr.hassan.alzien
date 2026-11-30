"use server";

import { revalidatePath } from "next/cache";

import { ChangeAppointmentStatusUseCase } from "@/application/use-cases/appointments/change-appointment-status.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createAppointmentServices } from "@/presentation/server/appointments";

import { resolveAppointmentLocale } from "./action-context";
import type { AppointmentActionState } from "./appointment-action-types";
import { toAppointmentErrorState } from "./error-mapping";

/**
 * Called directly from the status control, so the appointment id is validated
 * by the use case and the RPC re-checks the active dentist on the server.
 */
export async function changeAppointmentStatusAction(input: {
  locale: string;
  appointmentId: string;
  status: string;
  cancellationReason: string;
}): Promise<AppointmentActionState> {
  const locale = await resolveAppointmentLocale(input.locale);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const services = await createAppointmentServices();
    const result = await new ChangeAppointmentStatusUseCase(
      services.appointments,
    ).execute(input.appointmentId, {
      status: input.status,
      cancellationReason: input.cancellationReason,
    });

    if (!result.ok) {
      return toAppointmentErrorState(result.error);
    }
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/appointments`);
  revalidatePath(`/${locale}/appointments/${input.appointmentId}`);
  revalidatePath(`/${locale}/dashboard`);

  return { status: "status_changed" };
}
