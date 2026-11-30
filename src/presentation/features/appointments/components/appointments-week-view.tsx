import { Plus } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { AppointmentListItem } from "@/domain/entities/appointment";
import type { WorkingHours } from "@/domain/entities/working-hours";
import { weekdayOfDateOnly } from "@/domain/policies/appointment";
import {
  addDaysToDateOnly,
  getClinicDateOnly,
} from "@/domain/policies/clinic-time";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";

import { instantClockTime } from "../lib/calendar";
import {
  formatDayNumber,
  formatMonthShort,
  formatWeekdayShort,
} from "../lib/format";
import {
  buildAppointmentDetailsHref,
  buildNewAppointmentHref,
} from "../lib/hrefs";

export async function AppointmentsWeekView({
  locale,
  weekStart,
  timeZone,
  items,
  workingHours,
}: {
  locale: Locale;
  weekStart: string;
  timeZone: string;
  items: readonly AppointmentListItem[];
  workingHours: readonly WorkingHours[];
}) {
  const t = await getTranslations({ locale, namespace: "Appointments" });
  const days = Array.from({ length: 7 }, (_, index) =>
    addDaysToDateOnly(weekStart, index),
  );

  const byDate = new Map<string, AppointmentListItem[]>();

  for (const appointment of items) {
    const key = getClinicDateOnly(new Date(appointment.startAt), timeZone);
    const bucket = byDate.get(key);

    if (bucket) {
      bucket.push(appointment);
    } else {
      byDate.set(key, [appointment]);
    }
  }

  return (
    <div
      aria-label={t("a11y.weekGrid")}
      className="grid gap-3 md:grid-cols-2 xl:grid-cols-7"
    >
      {days.map((date) => {
        const weekday = weekdayOfDateOnly(date);
        const isClosed =
          weekday === null ||
          !workingHours.some((period) => period.weekday === weekday);
        const dayItems = byDate.get(date) ?? [];

        return (
          <section
            className="flex min-h-48 flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-soft"
            key={date}
          >
            <header className="border-b border-slate-100 pb-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {formatWeekdayShort(date, locale) ?? date}
              </p>
              <div className="mt-0.5 flex items-baseline justify-between gap-2">
                <p className="text-lg font-bold text-slate-900">
                  {formatDayNumber(date, locale) ?? date}
                </p>
                <p className="text-xs text-slate-500">
                  {formatMonthShort(date, locale) ?? ""}
                </p>
              </div>
              {isClosed ? (
                <Badge className="mt-1" variant="neutral">
                  {t("calendar.weekClosed")}
                </Badge>
              ) : null}
            </header>

            <ul className="mt-2 flex-1 space-y-1.5">
              {dayItems.length === 0 ? (
                <li className="py-3 text-center text-xs text-slate-400">
                  {t("calendar.noAppointments")}
                </li>
              ) : (
                dayItems.map((appointment) => (
                  <li key={appointment.id}>
                    <Link
                      className="block rounded-lg border border-slate-100 bg-slate-50/60 p-2 transition hover:border-brand-200 hover:bg-brand-50/50"
                      href={buildAppointmentDetailsHref(locale, appointment.id)}
                    >
                      <span className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-700">
                          {instantClockTime(appointment.startAt, timeZone) ??
                            "—"}
                        </span>
                        <span
                          aria-label={t(`status.${appointment.status}`)}
                          className={`size-2 rounded-full ${
                            appointment.status === "cancelled"
                              ? "bg-rose-500"
                              : appointment.status === "no_show"
                                ? "bg-amber-500"
                                : appointment.status === "completed"
                                  ? "bg-slate-400"
                                  : appointment.status === "confirmed"
                                    ? "bg-emerald-500"
                                    : "bg-brand-500"
                          }`}
                        />
                      </span>
                      <span className="mt-0.5 block truncate text-xs font-medium text-slate-800">
                        {appointment.patientName}
                      </span>
                    </Link>
                  </li>
                ))
              )}
            </ul>

            {isClosed ? null : (
              <Link
                className="mt-2 inline-flex items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 px-2 py-1.5 text-xs font-semibold text-slate-500 transition hover:border-brand-300 hover:text-brand-700"
                href={buildNewAppointmentHref(locale, { date })}
              >
                <Plus aria-hidden="true" className="size-3.5" />
                {t("addAppointment")}
              </Link>
            )}
          </section>
        );
      })}
    </div>
  );
}
