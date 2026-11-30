import { getTranslations } from "next-intl/server";

import type { Patient } from "@/domain/entities/patient";
import { calculateAge } from "@/domain/policies/patient";
import type { Locale } from "@/i18n/config";

import {
  formatCalendarDate,
  formatCount,
  formatTimestamp,
  genderTranslationKey,
} from "../lib/format";

function InfoRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium text-slate-800">{children}</dd>
    </div>
  );
}

export async function PatientInfoCard({
  locale,
  patient,
  timeZone,
}: {
  locale: Locale;
  patient: Patient;
  timeZone: string;
}) {
  const t = await getTranslations({ locale, namespace: "Patients" });
  const dateOfBirth = formatCalendarDate(patient.dateOfBirth, locale);
  const age = patient.dateOfBirth ? calculateAge(patient.dateOfBirth) : null;
  const notSet = t("details.notSet");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
      <h2 className="text-base font-bold text-slate-900">
        {t("details.infoTitle")}
      </h2>

      <dl className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <InfoRow label={t("details.fullName")}>{patient.fullName}</InfoRow>
        <InfoRow label={t("details.phone")}>
          <span dir="auto">{patient.phone}</span>
        </InfoRow>
        <InfoRow label={t("details.email")}>
          {patient.email ? (
            <span dir="ltr">{patient.email}</span>
          ) : (
            <span className="text-slate-400">{notSet}</span>
          )}
        </InfoRow>
        <InfoRow label={t("details.dateOfBirth")}>
          {dateOfBirth ?? <span className="text-slate-400">{notSet}</span>}
        </InfoRow>
        <InfoRow label={t("details.age")}>
          {age !== null ? (
            t("details.ageValue", { age: formatCount(age, locale) })
          ) : (
            <span className="text-slate-400">{notSet}</span>
          )}
        </InfoRow>
        <InfoRow label={t("details.gender")}>
          {patient.gender ? (
            t(`gender.${genderTranslationKey(patient.gender)}`)
          ) : (
            <span className="text-slate-400">{notSet}</span>
          )}
        </InfoRow>
        <InfoRow label={t("details.address")}>
          {patient.address ?? (
            <span className="text-slate-400">{notSet}</span>
          )}
        </InfoRow>
        <InfoRow label={t("details.createdAt")}>
          {formatTimestamp(patient.createdAt, locale, timeZone) ?? notSet}
        </InfoRow>
        <InfoRow label={t("details.updatedAt")}>
          {formatTimestamp(patient.updatedAt, locale, timeZone) ?? notSet}
        </InfoRow>
      </dl>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {t("details.notes")}
        </p>
        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
          {patient.notes ? (
            patient.notes
          ) : (
            <span className="text-slate-400">{notSet}</span>
          )}
        </p>
      </div>
    </section>
  );
}
