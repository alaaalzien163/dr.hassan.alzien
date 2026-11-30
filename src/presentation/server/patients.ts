import "server-only";

import { cache } from "react";

import { GetClinicSettingsSnapshotUseCase } from "@/application/use-cases/dashboard/get-clinic-settings-snapshot.use-case";
import { ArchivePatientUseCase } from "@/application/use-cases/patients/archive-patient.use-case";
import { CheckPossibleDuplicatePatientUseCase } from "@/application/use-cases/patients/check-possible-duplicate-patient.use-case";
import { CreatePatientPhotoSignedUrlUseCase } from "@/application/use-cases/patients/create-patient-photo-signed-url.use-case";
import { CreatePatientUseCase } from "@/application/use-cases/patients/create-patient.use-case";
import { GetPatientAppointmentHistoryUseCase } from "@/application/use-cases/patients/get-patient-appointment-history.use-case";
import { GetPatientByIdUseCase } from "@/application/use-cases/patients/get-patient-by-id.use-case";
import { GetPatientInvoiceHistoryUseCase } from "@/application/use-cases/patients/get-patient-invoice-history.use-case";
import { ListPatientsUseCase } from "@/application/use-cases/patients/list-patients.use-case";
import { RemovePatientPhotoUseCase } from "@/application/use-cases/patients/remove-patient-photo.use-case";
import { ReplacePatientPhotoUseCase } from "@/application/use-cases/patients/replace-patient-photo.use-case";
import { RestorePatientUseCase } from "@/application/use-cases/patients/restore-patient.use-case";
import { UpdatePatientUseCase } from "@/application/use-cases/patients/update-patient.use-case";
import type {
  Patient,
  PatientAppointment,
  PatientInvoice,
  PatientListItem,
  PatientStatus,
} from "@/domain/entities/patient";
import type { PatientDataErrorCode } from "@/domain/errors/patient-error";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { SupabaseClinicSettingsRepository } from "@/infrastructure/clinic/supabase-clinic-settings-repository";
import { SupabasePatientPhotoStorage } from "@/infrastructure/patients/supabase-patient-photo-storage";
import { SupabasePatientRepository } from "@/infrastructure/patients/supabase-patient-repository";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";

import { err, ok, type Result } from "@/application/result";

const SIGNED_URL_TTL_SECONDS = 60 * 60;

export type PatientPageErrorCode = PatientDataErrorCode | "configuration";

export async function createPatientServices() {
  const client = await createSupabaseServerClient();

  return {
    patients: new SupabasePatientRepository(client),
    photos: new SupabasePatientPhotoStorage(client),
    settings: new SupabaseClinicSettingsRepository(client),
  };
}

export interface PatientsListPageData {
  readonly items: readonly PatientListItem[];
  readonly total: number;
  readonly activeTotal: number;
  readonly status: PatientStatus;
  readonly page: number;
  readonly pageSize: number;
  readonly search: string | null;
  readonly photoUrls: ReadonlyMap<string, string>;
}

export const loadPatientsListPageData = cache(
  async (input: {
    search: string | null;
    status: PatientStatus;
    page: number;
    pageSize: number;
  }): Promise<Result<PatientsListPageData, PatientPageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createPatientServices();
      const listResult = await new ListPatientsUseCase(
        services.patients,
      ).execute(input);

      if (!listResult.ok) {
        return err(listResult.error);
      }

      const activeTotal = await services.patients.countActive();
      const paths = listResult.value.items
        .map((item) => item.photoPath)
        .filter((path): path is string => Boolean(path));
      const photoUrls = await services.photos.createSignedUrls(
        paths,
        SIGNED_URL_TTL_SECONDS,
      );

      return ok({
        items: listResult.value.items,
        total: listResult.value.total,
        activeTotal,
        status: input.status,
        page: input.page,
        pageSize: input.pageSize,
        search: input.search,
        photoUrls,
      });
    } catch {
      return err("unexpected");
    }
  },
);

export interface PatientDetailsPageData {
  readonly patient: Patient;
  readonly photoUrl: string | null;
  readonly appointments: readonly PatientAppointment[];
  readonly invoices: readonly PatientInvoice[];
  readonly timeZone: string;
  readonly defaultCurrencyCode: string | null;
}

export const loadPatientDetailsPageData = cache(
  async (
    patientId: string,
  ): Promise<Result<PatientDetailsPageData, PatientPageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createPatientServices();
      const patientResult = await new GetPatientByIdUseCase(
        services.patients,
      ).execute(patientId);

      if (!patientResult.ok) {
        return err(patientResult.error);
      }

      const [appointmentsResult, invoicesResult, settingsResult] =
        await Promise.all([
          new GetPatientAppointmentHistoryUseCase(services.patients).execute(
            patientId,
          ),
          new GetPatientInvoiceHistoryUseCase(services.patients).execute(
            patientId,
          ),
          new GetClinicSettingsSnapshotUseCase(services.settings).execute(),
        ]);

      if (!appointmentsResult.ok) {
        return err(appointmentsResult.error);
      }

      if (!invoicesResult.ok) {
        return err(invoicesResult.error);
      }

      const settings = settingsResult.ok ? settingsResult.value : null;
      const photoUrl = patientResult.value.photoPath
        ? await new CreatePatientPhotoSignedUrlUseCase(
            services.photos,
          ).execute(patientResult.value.photoPath)
        : null;

      return ok({
        patient: patientResult.value,
        photoUrl: photoUrl && photoUrl.ok ? photoUrl.value : null,
        appointments: appointmentsResult.value,
        invoices: invoicesResult.value,
        timeZone: settings?.timeZone ?? "UTC",
        defaultCurrencyCode: settings?.currencyCode ?? null,
      });
    } catch {
      return err("unexpected");
    }
  },
);

export interface PatientEditPageData {
  readonly patient: Patient;
  readonly photoUrl: string | null;
}

export const loadPatientEditPageData = cache(
  async (
    patientId: string,
  ): Promise<Result<PatientEditPageData, PatientPageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createPatientServices();
      const patientResult = await new GetPatientByIdUseCase(
        services.patients,
      ).execute(patientId);

      if (!patientResult.ok) {
        return err(patientResult.error);
      }

      const photoUrl = patientResult.value.photoPath
        ? await new CreatePatientPhotoSignedUrlUseCase(
            services.photos,
          ).execute(patientResult.value.photoPath)
        : null;

      return ok({
        patient: patientResult.value,
        photoUrl: photoUrl && photoUrl.ok ? photoUrl.value : null,
      });
    } catch {
      return err("unexpected");
    }
  },
);

export {
  ArchivePatientUseCase,
  CheckPossibleDuplicatePatientUseCase,
  CreatePatientUseCase,
  RemovePatientPhotoUseCase,
  ReplacePatientPhotoUseCase,
  RestorePatientUseCase,
  UpdatePatientUseCase,
};
