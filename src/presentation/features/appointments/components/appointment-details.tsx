import { ArrowLeft, CalendarClock, ExternalLink, Pencil } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { AppointmentWithPatient } from "@/domain/entities/appointment";
import { appointmentDurationMinutes, isEditableStatus } from "@/domain/policies/appointment";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import { buttonClasses } from "@/presentation/components/ui/button";

import {
  formatDateTimeShort,
  formatDateShort,
  formatTimeRange,
} from "../lib/format";
import {
  buildAppointmentEditHref,
  buildPatientProfileHref,
} from "../lib/hrefs";
import { statusBadgeVariant } from "../lib/status";
import { AppointmentStatusControls } from "./appointment-status-controls";

export async function AppointmentDetails({
  locale,
  appointment,
  timeZone,
}: {
  locale: Locale;
  appointment: AppointmentWithPatient;
  timeZone: string;
}) {
  const t = await getTranslations({ locale, namespace: "Appointments" });
  const duration = appointmentDurationMinutes(
    appointment.startAt,
    appointment.endAt,
  );
  const editable = isEditableStatus(appointment.status);

  return (
    <div className="space-y-6">
      <Link
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-slate-800"
        href={`/${locale}/appointments`}
      >
        <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
        {t("details.back")}
      </Link>

      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {appointment.patient.fullName}
            </h1>
            <Badge variant={statusBadgeVariant(appointment.status)}>
              {t(`status.${appointment.status}`)}
            </Badge>
          </div>
          <p className="mt-1 text-sm font-medium text-slate-700" dir="ltr">
            {appointment.patient.phone}
          </p>
          {appointment.patient.email ? (
            <p className="mt-0.5 truncate text-sm text-slate-500" dir="ltr">
              {appointment.patient.email}
            </p>
          ) : null}
          <Link
            className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 transition hover:text-brand-800"
            href={buildPatientProfileHref(locale, appointment.patient.id)}
          >
            <ExternalLink aria-hidden="true" className="size-4" />
            {t("details.openPatient")}
          </Link>
        </div>

        {editable ? (
          <Link
            className={buttonClasses({ variant: "secondary", size: "md" })}
            href={buildAppointmentEditHref(locale, appointment.id)}
          >
            <Pencil aria-hidden="true" className="size-4" />
            {t("details.edit")}
          </Link>
        ) : null}
      </header>

      {!editable ? (
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {t("details.finalNotice")}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <CalendarClock aria-hidden="true" className="size-4 text-slate-400" />
            {t("details.schedule")}
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start justify-between gap-4">
              <dt className="text-slate-500">{t("details.date")}</dt>
              <dd className="text-end font-medium text-slate-900">
                {formatDateShort(appointment.startAt, locale, timeZone) ?? "—"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-slate-500">{t("details.time")}</dt>
              <dd className="text-end font-medium text-slate-900">
                {formatTimeRange(
                  appointment.startAt,
                  appointment.endAt,
                  locale,
                  timeZone,
                )}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-slate-500">{t("details.duration")}</dt>
              <dd className="text-end font-medium text-slate-900">
                {duration === null
                  ? t("details.notSet")
                  : t("form.durationMinutes", { minutes: duration })}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-slate-500">{t("details.status")}</dt>
              <dd className="text-end">
                <Badge variant={statusBadgeVariant(appointment.status)}>
                  {t(`status.${appointment.status}`)}
                </Badge>
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-slate-500">{t("details.timeZone")}</dt>
              <dd className="text-end font-medium text-slate-900" dir="ltr">
                {timeZone}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
          <h2 className="text-base font-bold text-slate-900">
            {t("details.clinical")}
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-slate-500">{t("details.reason")}</dt>
              <dd className="mt-0.5 whitespace-pre-line text-slate-900">
                {appointment.reason ?? t("details.notSet")}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{t("details.notes")}</dt>
              <dd className="mt-0.5 whitespace-pre-line text-slate-900">
                {appointment.notes ?? t("details.notSet")}
              </dd>
            </div>
            {appointment.cancellationReason ? (
              <div>
                <dt className="text-slate-500">
                  {t("details.cancellationReason")}
                </dt>
                <dd className="mt-0.5 whitespace-pre-line text-slate-900">
                  {appointment.cancellationReason}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>
      </div>

      {editable ? (
        <AppointmentStatusControls
          appointmentId={appointment.id}
          locale={locale}
          status={appointment.status}
        />
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
        <h2 className="text-base font-bold text-slate-900">
          {t("details.record")}
        </h2>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div className="flex items-start justify-between gap-4">
            <dt className="text-slate-500">{t("details.createdAt")}</dt>
            <dd className="text-end font-medium text-slate-900">
              {formatDateTimeShort(appointment.createdAt, locale, timeZone) ??
                "—"}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-4">
            <dt className="text-slate-500">{t("details.updatedAt")}</dt>
            <dd className="text-end font-medium text-slate-900">
              {formatDateTimeShort(appointment.updatedAt, locale, timeZone) ??
                "—"}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
