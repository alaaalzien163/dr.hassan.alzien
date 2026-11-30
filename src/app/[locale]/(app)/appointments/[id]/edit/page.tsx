import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { appointmentIdSchema } from "@/application/validation/appointment";
import { isEditableStatus } from "@/domain/policies/appointment";
import { getZonedDateTimeParts } from "@/domain/policies/clinic-time";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { buttonClasses } from "@/presentation/components/ui/button";
import { AppointmentForm } from "@/presentation/features/appointments/components/appointment-form";
import { requireDentist } from "@/presentation/server/auth";
import { loadAppointmentEditPageData } from "@/presentation/server/appointments";

export const instant = false;

type EditAppointmentPageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export async function generateMetadata({
  params,
}: EditAppointmentPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Appointments" });

  return {
    title: t("form.editTitle"),
    description: t("form.editDescription"),
  };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Clinic-local wall clock used to prefill the edit form without shifting. */
function toLocalParts(
  startAt: string,
  endAt: string,
  timeZone: string,
): { date: string; startTime: string; endTime: string } | null {
  try {
    const start = getZonedDateTimeParts(new Date(startAt), timeZone);
    const end = getZonedDateTimeParts(new Date(endAt), timeZone);

    return {
      date: `${start.year}-${pad(start.month)}-${pad(start.day)}`,
      startTime: `${pad(start.hour)}:${pad(start.minute)}`,
      endTime: `${pad(end.hour)}:${pad(end.minute)}`,
    };
  } catch {
    return null;
  }
}

export default async function EditAppointmentPage({
  params,
}: EditAppointmentPageProps) {
  const { locale, id } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  if (!appointmentIdSchema.safeParse(id).success) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Appointments" });
  const result = await loadAppointmentEditPageData(id);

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

  const { appointment, timeZone, workingHours } = result.value;
  const local = toLocalParts(appointment.startAt, appointment.endAt, timeZone);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t("form.editTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {t("form.editDescription")}
        </p>
      </header>

      {!isEditableStatus(appointment.status) ? (
        <div className="space-y-4">
          <Alert title={t("details.finalNotice")} variant="warning">
            {t("errors.not_editable")}
          </Alert>
          <Link
            className={buttonClasses({ variant: "secondary", size: "md" })}
            href={`/${locale}/appointments/${appointment.id}`}
          >
            {t("details.back")}
          </Link>
        </div>
      ) : local === null ? (
        <Alert variant="error">{t("errors.invalid_time_range")}</Alert>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
          <AppointmentForm
            initial={{
              appointmentId: appointment.id,
              patient: {
                id: appointment.patient.id,
                fullName: appointment.patient.fullName,
                phone: appointment.patient.phone,
              },
              date: local.date,
              startTime: local.startTime,
              endTime: local.endTime,
              reason: appointment.reason ?? "",
              notes: appointment.notes ?? "",
            }}
            locale={locale}
            mode="edit"
            workingHours={workingHours}
          />
        </div>
      )}
    </div>
  );
}
