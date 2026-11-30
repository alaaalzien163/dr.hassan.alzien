import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { isLocale } from "@/i18n/config";
import { PatientForm } from "@/presentation/features/patients/components/patient-form";
import { requireDentist } from "@/presentation/server/auth";

export const instant = false;

type NewPatientPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: NewPatientPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Patients" });

  return {
    title: t("form.createTitle"),
    description: t("form.createDescription"),
  };
}

export default async function NewPatientPage({ params }: NewPatientPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);
  const t = await getTranslations({ locale, namespace: "Patients" });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t("form.createTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {t("form.createDescription")}
        </p>
      </header>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
        <PatientForm locale={locale} mode="create" photoUrl={null} />
      </div>
    </div>
  );
}
