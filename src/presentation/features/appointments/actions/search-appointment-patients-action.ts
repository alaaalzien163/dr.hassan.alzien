"use server";

import { SearchSelectablePatientsUseCase } from "@/application/use-cases/appointments/search-selectable-patients.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createAppointmentServices } from "@/presentation/server/appointments";

import { resolveAppointmentLocale } from "./action-context";
import type { AppointmentPatientSearchState } from "./appointment-action-types";

export async function searchAppointmentPatientsAction(input: {
  locale: string;
  term: string;
}): Promise<AppointmentPatientSearchState> {
  await resolveAppointmentLocale(input.locale);

  if (!readSupabaseEnv()) {
    return { status: "error" };
  }

  try {
    const services = await createAppointmentServices();
    const result = await new SearchSelectablePatientsUseCase(
      services.patients,
    ).execute(input.term);

    if (!result.ok) {
      return { status: "error" };
    }

    return { status: "ok", patients: result.value };
  } catch {
    return { status: "error" };
  }
}
