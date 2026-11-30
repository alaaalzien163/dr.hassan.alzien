import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { patientIdSchema } from "@/application/validation/patient";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { buttonClasses } from "@/presentation/components/ui/button";
import { PatientForm } from "@/presentation/features/patients/components/patient-form";
import { requireDentist } from "@/presentation/server/auth";
import { loadPatientEditPageData } from "@/presentation/server/patients";

export const instant = false;

type EditPatientPageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export async function generateMetadata({
  params,
}: EditPatientPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Patients" });

  return {
    title: t("form.editTitle"),
    description: t("form.editDescription"),
  };
}

export default async function EditPatientPage({
  params,
}: EditPatientPageProps) {
  const { locale, id } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  if (!patientIdSchema.safeParse(id).success) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Patients" });
  const result = await loadPatientEditPageData(id);

  if (!result.ok) {
    if (result.error === "not_found") {
      notFound();
    }

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  const { patient, photoUrl } = result.value;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t("form.editTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t("form.editDescription")}</p>
      </header>

      {patient.archivedAt ? (
        <div className="space-y-4">
          <Alert title={t("status.archived")} variant="warning">
            {t("archive.archivedActionHint")}
          </Alert>
          <Link
            className={buttonClasses({ variant: "secondary", size: "md" })}
            href={`/${locale}/patients/${patient.id}`}
          >
            {t("details.back")}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {patient.photoPath && !photoUrl ? (
            <Alert variant="info">{t("errors.photoPreviewUnavailable")}</Alert>
          ) : null}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
            <PatientForm
              locale={locale}
              mode="edit"
              patient={{
                id: patient.id,
                fullName: patient.fullName,
                phone: patient.phone,
                email: patient.email,
                dateOfBirth: patient.dateOfBirth,
                gender: patient.gender,
                address: patient.address,
                notes: patient.notes,
                hasPhoto: Boolean(patient.photoPath),
              }}
              photoUrl={photoUrl}
            />
          </div>
        </div>
      )}
    </div>
  );
}
