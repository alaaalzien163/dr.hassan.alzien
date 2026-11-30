import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { patientIdSchema } from "@/application/validation/patient";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { PatientAppointmentHistory, PatientInvoiceHistory } from "@/presentation/features/patients/components/patient-history";
import { PatientHistoryTabs } from "@/presentation/features/patients/components/patient-history-tabs";
import { PatientDetailsHeader } from "@/presentation/features/patients/components/patient-details-header";
import { PatientInfoCard } from "@/presentation/features/patients/components/patient-info-card";
import { requireDentist } from "@/presentation/server/auth";
import { loadPatientDetailsPageData } from "@/presentation/server/patients";

export const instant = false;

const PHOTO_ERROR_CODES = [
  "photo_missing",
  "photo_too_large",
  "photo_type_invalid",
  "storage_failed",
  "permission",
  "network",
  "invalid_path",
  "unexpected",
] as const;

type PhotoErrorCode = (typeof PHOTO_ERROR_CODES)[number];

type PatientDetailsPageProps = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readPhotoError(value: unknown): PhotoErrorCode | null {
  const raw = Array.isArray(value) ? value[0] : value;

  return typeof raw === "string" &&
    (PHOTO_ERROR_CODES as readonly string[]).includes(raw)
    ? (raw as PhotoErrorCode)
    : null;
}

export async function generateMetadata({
  params,
}: PatientDetailsPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Patients" });

  return {
    title: t("details.pageTitle"),
    description: t("description"),
  };
}

export default async function PatientDetailsPage({
  params,
  searchParams,
}: PatientDetailsPageProps) {
  const { locale, id } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  if (!patientIdSchema.safeParse(id).success) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Patients" });
  const result = await loadPatientDetailsPageData(id);

  if (!result.ok) {
    if (result.error === "not_found") {
      notFound();
    }

    return (
      <div className="space-y-4">
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  const data = result.value;
  const photoError = readPhotoError((await searchParams).photo);

  return (
    <div className="space-y-6">
      <PatientDetailsHeader
        locale={locale}
        patient={data.patient}
        photoUrl={data.photoUrl}
      />

      {data.patient.archivedAt ? (
        <Alert title={t("status.archived")} variant="warning">
          {t("archive.archivedBanner")}
        </Alert>
      ) : null}

      {photoError ? (
        <Alert title={t("photo.uploadFailed")} variant="warning">
          {t(`errors.${photoError}`)}
        </Alert>
      ) : null}

      {data.patient.photoPath && !data.photoUrl ? (
        <Alert variant="info">{t("errors.photoPreviewUnavailable")}</Alert>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
        <PatientHistoryTabs
          tabs={[
            {
              id: "overview",
              label: t("details.overview"),
              content: (
                <PatientInfoCard
                  locale={locale}
                  patient={data.patient}
                  timeZone={data.timeZone}
                />
              ),
            },
            {
              id: "appointments",
              label: t("details.appointments"),
              count: data.appointments.length,
              content: (
                <PatientAppointmentHistory
                  appointments={data.appointments}
                  locale={locale}
                  timeZone={data.timeZone}
                />
              ),
            },
            {
              id: "invoices",
              label: t("details.invoices"),
              count: data.invoices.length,
              content: (
                <PatientInvoiceHistory
                  defaultCurrencyCode={data.defaultCurrencyCode}
                  invoices={data.invoices}
                  locale={locale}
                />
              ),
            },
          ]}
        />
      </section>
    </div>
  );
}
