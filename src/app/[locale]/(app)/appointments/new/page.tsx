import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import type { WorkingHours } from "@/domain/entities/working-hours";
import {
  timeToMinutes,
  weekdayOfDateOnly,
} from "@/domain/policies/appointment";
import { isValidDateOnly } from "@/domain/policies/patient";
import { isValidTime } from "@/domain/policies/working-hours";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { AppointmentForm } from "@/presentation/features/appointments/components/appointment-form";
import { requireDentist } from "@/presentation/server/auth";
import { loadAppointmentFormPageData } from "@/presentation/server/appointments";

export const instant = false;

type NewAppointmentPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: NewAppointmentPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Appointments" });

  return {
    title: t("form.createTitle"),
    description: t("form.createDescription"),
  };
}

function firstString(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }

  return null;
}

function addMinutes(time: string, minutes: number): string {
  const total = timeToMinutes(time);

  if (total === null) {
    return time;
  }

  const value = Math.min(total + minutes, 24 * 60 - 1);

  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(
    value % 60,
  ).padStart(2, "0")}`;
}

/** First configured period of a date, used only as a neutral prefill. */
function defaultSlot(
  date: string,
  workingHours: readonly WorkingHours[],
): { startTime: string; endTime: string } {
  const weekday = weekdayOfDateOnly(date);
  const period =
    weekday === null
      ? undefined
      : workingHours.find((item) => item.weekday === weekday);

  if (!period) {
    return { startTime: "", endTime: "" };
  }

  const opens = timeToMinutes(period.opensAt);
  const closes = timeToMinutes(period.closesAt);

  if (opens === null || closes === null) {
    return { startTime: "", endTime: "" };
  }

  const startTime = period.opensAt;
  const endTime =
    closes - opens >= 30 ? addMinutes(startTime, 30) : period.closesAt;

  return { startTime, endTime };
}

export default async function NewAppointmentPage({
  params,
  searchParams,
}: NewAppointmentPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  const t = await getTranslations({ locale, namespace: "Appointments" });
  const result = await loadAppointmentFormPageData();

  if (!result.ok) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  const data = result.value;
  const raw = await searchParams;
  const requestedDate = firstString(raw.date);
  const date =
    requestedDate && isValidDateOnly(requestedDate)
      ? requestedDate
      : data.today;
  const fallback = defaultSlot(date, data.workingHours);
  const rawStart = firstString(raw.start);
  const rawEnd = firstString(raw.end);
  const requestedSlotIsValid =
    rawStart !== null &&
    rawEnd !== null &&
    isValidTime(rawStart) &&
    isValidTime(rawEnd) &&
    (timeToMinutes(rawEnd) ?? 0) > (timeToMinutes(rawStart) ?? 0);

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
        <AppointmentForm
          initial={{
            patient: null,
            date,
            startTime:
              requestedSlotIsValid && rawStart ? rawStart : fallback.startTime,
            endTime:
              requestedSlotIsValid && rawEnd ? rawEnd : fallback.endTime,
            reason: "",
            notes: "",
          }}
          locale={locale}
          mode="create"
          workingHours={data.workingHours}
        />
      </div>
    </div>
  );
}
