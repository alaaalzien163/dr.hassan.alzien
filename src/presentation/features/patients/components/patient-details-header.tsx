import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { Patient } from "@/domain/entities/patient";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import { buttonClasses } from "@/presentation/components/ui/button";

import { PatientArchiveButton } from "./patient-archive-button";
import { PatientAvatar } from "./patient-avatar";

export async function PatientDetailsHeader({
  locale,
  patient,
  photoUrl,
}: {
  locale: Locale;
  patient: Patient;
  photoUrl: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Patients" });
  const isArchived = Boolean(patient.archivedAt);

  return (
    <header className="space-y-4">
      <Link
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-slate-800"
        href={`/${locale}/patients${isArchived ? "?status=archived" : ""}`}
      >
        <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
        {t("details.back")}
      </Link>

      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <PatientAvatar
            alt={t("details.photoAlt", { name: patient.fullName })}
            fullName={patient.fullName}
            photoUrl={photoUrl}
            size="lg"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {patient.fullName}
              </h1>
              <Badge variant={isArchived ? "neutral" : "success"}>
                {isArchived ? t("status.archived") : t("status.active")}
              </Badge>
            </div>
            <p className="mt-1 text-sm font-medium text-slate-700" dir="auto">
              {patient.phone}
            </p>
            {patient.email ? (
              <p className="mt-0.5 truncate text-sm text-slate-500" dir="ltr">
                {patient.email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isArchived ? (
            <PatientArchiveButton
              locale={locale}
              mode="restore"
              patientId={patient.id}
              patientName={patient.fullName}
              redirectTo={`/${locale}/patients/${patient.id}`}
              size="md"
            />
          ) : (
            <>
              <Link
                className={buttonClasses({ variant: "secondary", size: "md" })}
                href={`/${locale}/patients/${patient.id}/edit`}
              >
                <Pencil aria-hidden="true" className="size-4" />
                {t("details.edit")}
              </Link>
              <PatientArchiveButton
                locale={locale}
                mode="archive"
                patientId={patient.id}
                patientName={patient.fullName}
                redirectTo={`/${locale}/patients`}
                size="md"
              />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
