import "server-only";

import { cache } from "react";

import { toAppointmentPageErrorCode } from "@/application/appointment-error";
import { GetAppointmentUseCase } from "@/application/use-cases/appointments/get-appointment.use-case";
import { GetAppointmentsForRangeUseCase } from "@/application/use-cases/appointments/get-appointments-for-range.use-case";
import { ListAppointmentsUseCase } from "@/application/use-cases/appointments/list-appointments.use-case";
import { GetClinicSettingsSnapshotUseCase } from "@/application/use-cases/dashboard/get-clinic-settings-snapshot.use-case";
import { GetWorkingHoursUseCase } from "@/application/use-cases/settings/get-working-hours.use-case";
import {
  APPOINTMENT_RANGE_LIMIT,
  type AppointmentListParams,
} from "@/application/validation/appointment";
import type {
  AppointmentListItem,
  AppointmentStatus,
  AppointmentView,
  AppointmentWithPatient,
} from "@/domain/entities/appointment";
import type { WorkingHours } from "@/domain/entities/working-hours";
import type { AppointmentDataErrorCode } from "@/domain/errors/appointment-error";
import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";
import { weekdayOfDateOnly } from "@/domain/policies/appointment";
import {
  addDaysToDateOnly,
  getClinicDayBoundsForDate,
  todayDateOnlyInTimeZone,
} from "@/domain/policies/clinic-time";
import { isValidTimeZone } from "@/domain/policies/clinic-settings";
import { SupabaseClinicSettingsRepository } from "@/infrastructure/clinic/supabase-clinic-settings-repository";
import { SupabaseWorkingHoursRepository } from "@/infrastructure/clinic/supabase-working-hours-repository";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { SupabaseAppointmentRepository } from "@/infrastructure/appointments/supabase-appointment-repository";
import { SupabasePatientRepository } from "@/infrastructure/patients/supabase-patient-repository";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";

import { err, ok, type Result } from "@/application/result";

export type AppointmentPageErrorCode =
  | AppointmentDataErrorCode
  | ClinicDataErrorCode
  | "configuration"
  | "time_zone_missing";

export async function createAppointmentServices() {
  const client = await createSupabaseServerClient();

  return {
    appointments: new SupabaseAppointmentRepository(client),
    patients: new SupabasePatientRepository(client),
    workingHours: new SupabaseWorkingHoursRepository(client),
    settings: new SupabaseClinicSettingsRepository(client),
  };
}

/**
 * Resolves the clinic timezone or fails loudly.
 *
 * Appointments are stored as instants and rendered in the clinic timezone, so
 * silently falling back to UTC would shift every displayed time. A missing or
 * invalid setting is therefore a configuration error, not a default.
 */
async function resolveClinicTimeZone(
  settings: SupabaseClinicSettingsRepository,
): Promise<Result<string, AppointmentPageErrorCode>> {
  const result = await new GetClinicSettingsSnapshotUseCase(settings).execute();

  if (!result.ok) {
    return err(result.error);
  }

  const timeZone = result.value?.timeZone ?? null;

  if (!timeZone || !isValidTimeZone(timeZone)) {
    return err("time_zone_missing");
  }

  return ok(timeZone);
}

export interface AppointmentsPageData {
  readonly timeZone: string;
  readonly today: string;
  readonly view: AppointmentView;
  readonly date: string;
  readonly weekStart: string;
  readonly items: readonly AppointmentListItem[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly status: AppointmentStatus | null;
  readonly search: string | null;
  readonly from: string | null;
  readonly to: string | null;
  readonly workingHours: readonly WorkingHours[];
}

export const loadAppointmentsPageData = cache(
  async (
    input: AppointmentListParams,
  ): Promise<Result<AppointmentsPageData, AppointmentPageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createAppointmentServices();
      const timeZoneResult = await resolveClinicTimeZone(services.settings);

      if (!timeZoneResult.ok) {
        return timeZoneResult;
      }

      const timeZone = timeZoneResult.value;
      const today = todayDateOnlyInTimeZone(timeZone);
      const date = input.date ?? today;
      const workingHoursResult = await new GetWorkingHoursUseCase(
        services.workingHours,
      ).execute();

      if (!workingHoursResult.ok) {
        return err(workingHoursResult.error);
      }

      const weekday = weekdayOfDateOnly(date);
      const weekStart =
        weekday === null ? date : addDaysToDateOnly(date, -weekday);

      let items: readonly AppointmentListItem[] = [];
      let total = 0;

      if (input.view === "list") {
        const fromBounds = input.from
          ? getClinicDayBoundsForDate(input.from, timeZone)
          : null;
        const toBounds = input.to
          ? getClinicDayBoundsForDate(input.to, timeZone)
          : null;

        const listResult = await new ListAppointmentsUseCase(
          services.appointments,
        ).execute({
          from: fromBounds ? fromBounds.start.toISOString() : null,
          to: toBounds ? toBounds.end.toISOString() : null,
          status: input.status,
          patientSearch: input.search,
          page: input.page,
          pageSize: input.pageSize,
        });

        if (!listResult.ok) {
          return err(toAppointmentPageErrorCode(listResult.error));
        }

        items = listResult.value.items;
        total = listResult.value.total;
      } else {
        const rangeStart =
          input.view === "week"
            ? getClinicDayBoundsForDate(weekStart, timeZone)
            : getClinicDayBoundsForDate(date, timeZone);
        const rangeEnd =
          input.view === "week"
            ? getClinicDayBoundsForDate(
                addDaysToDateOnly(weekStart, 7),
                timeZone,
              )
            : null;

        if (!rangeStart) {
          return err("invalid_time_range");
        }

        const end = rangeEnd ? rangeEnd.start : rangeStart.end;
        const rangeResult = await new GetAppointmentsForRangeUseCase(
          services.appointments,
        ).execute(
          rangeStart.start.toISOString(),
          end.toISOString(),
          APPOINTMENT_RANGE_LIMIT,
        );

        if (!rangeResult.ok) {
          return err(toAppointmentPageErrorCode(rangeResult.error));
        }

        items = rangeResult.value;
        total = items.length;
      }

      return ok({
        timeZone,
        today,
        view: input.view,
        date,
        weekStart,
        items,
        total,
        page: input.view === "list" ? input.page : 1,
        pageSize: input.pageSize,
        status: input.status,
        search: input.search,
        from: input.from,
        to: input.to,
        workingHours: workingHoursResult.value,
      });
    } catch {
      return err("unexpected");
    }
  },
);

export interface AppointmentDetailsPageData {
  readonly appointment: AppointmentWithPatient;
  readonly timeZone: string;
}

export const loadAppointmentDetailsPageData = cache(
  async (
    appointmentId: string,
  ): Promise<Result<AppointmentDetailsPageData, AppointmentPageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createAppointmentServices();
      const timeZoneResult = await resolveClinicTimeZone(services.settings);

      if (!timeZoneResult.ok) {
        return timeZoneResult;
      }

      const appointmentResult = await new GetAppointmentUseCase(
        services.appointments,
      ).execute(appointmentId);

      if (!appointmentResult.ok) {
        return err(toAppointmentPageErrorCode(appointmentResult.error));
      }

      return ok({
        appointment: appointmentResult.value,
        timeZone: timeZoneResult.value,
      });
    } catch {
      return err("unexpected");
    }
  },
);

export interface AppointmentFormPageData {
  readonly timeZone: string;
  readonly today: string;
  readonly workingHours: readonly WorkingHours[];
}

export const loadAppointmentFormPageData = cache(
  async (): Promise<Result<AppointmentFormPageData, AppointmentPageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createAppointmentServices();
      const timeZoneResult = await resolveClinicTimeZone(services.settings);

      if (!timeZoneResult.ok) {
        return timeZoneResult;
      }

      const workingHoursResult = await new GetWorkingHoursUseCase(
        services.workingHours,
      ).execute();

      if (!workingHoursResult.ok) {
        return err(workingHoursResult.error);
      }

      return ok({
        timeZone: timeZoneResult.value,
        today: todayDateOnlyInTimeZone(timeZoneResult.value),
        workingHours: workingHoursResult.value,
      });
    } catch {
      return err("unexpected");
    }
  },
);

export interface AppointmentEditPageData extends AppointmentFormPageData {
  readonly appointment: AppointmentWithPatient;
}

export const loadAppointmentEditPageData = cache(
  async (
    appointmentId: string,
  ): Promise<Result<AppointmentEditPageData, AppointmentPageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createAppointmentServices();
      const timeZoneResult = await resolveClinicTimeZone(services.settings);

      if (!timeZoneResult.ok) {
        return timeZoneResult;
      }

      const [appointmentResult, workingHoursResult] = await Promise.all([
        new GetAppointmentUseCase(services.appointments).execute(appointmentId),
        new GetWorkingHoursUseCase(services.workingHours).execute(),
      ]);

      if (!appointmentResult.ok) {
        return err(toAppointmentPageErrorCode(appointmentResult.error));
      }

      if (!workingHoursResult.ok) {
        return err(workingHoursResult.error);
      }

      return ok({
        appointment: appointmentResult.value,
        timeZone: timeZoneResult.value,
        today: todayDateOnlyInTimeZone(timeZoneResult.value),
        workingHours: workingHoursResult.value,
      });
    } catch {
      return err("unexpected");
    }
  },
);

export {
  GetAppointmentUseCase,
  GetAppointmentsForRangeUseCase,
  ListAppointmentsUseCase,
};
