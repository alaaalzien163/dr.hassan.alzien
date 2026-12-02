import { CalendarPlus, Clock } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { AppointmentListItem } from "@/domain/entities/appointment";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import { buttonClasses } from "@/presentation/components/ui/button";

import { buildFreeSlots } from "../lib/calendar";
import { formatClockTime, formatTimeRange } from "../lib/format";
import {
  buildAppointmentDetailsHref,
  buildNewAppointmentHref,
} from "../lib/hrefs";
import { statusBadgeVariant } from "../lib/status";

export async function AppointmentsDayView({
  locale,
  date,
  timeZone,
  items,
}: {
  locale: Locale;
  date: string;
  timeZone: string;
  items: readonly AppointmentListItem[];
}) {
  const t = await getTranslations({ locale, namespace: "Appointments" });
  const slots = buildFreeSlots({
    appointments: items,
    timeZone,
  });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section
        aria-label={t("calendar.appointmentsTitle")}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">
            {t("calendar.appointmentsTitle")}
          </h3>
          <span className="text-xs font-semibold text-slate-500">
            {t("calendar.appointmentCount", { count: items.length })}
          </span>
        </div>

        {items.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            {t("calendar.noAppointments")}
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {items.map((appointment) => (
              <li key={appointment.id}>
                <Link
                  className="block rounded-xl border border-slate-200 p-3 transition hover:border-brand-200 hover:bg-brand-50/40"
                  href={buildAppointmentDetailsHref(locale, appointment.id)}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <Clock aria-hidden="true" className="size-4 text-slate-400" />
                      {formatTimeRange(
                        appointment.startAt,
                        appointment.endAt,
                        locale,
                        timeZone,
                      )}
                    </span>
                    <Badge variant={statusBadgeVariant(appointment.status)}>
                      {t(`status.${appointment.status}`)}
                    </Badge>
                  </div>
                  <p className="mt-1.5 truncate text-sm font-medium text-slate-800">
                    {appointment.patientName}
                  </p>
                  {appointment.reason ? (
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {appointment.reason}
                    </p>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-label={t("calendar.availableTimes")}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"
      >
        <h3 className="text-base font-bold text-slate-900">
          {t("calendar.availableTimes")}
        </h3>

        {slots.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            {t("calendar.noAvailableTimes")}
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {slots.map((slot) => (
              <Link
                aria-label={t("calendar.addAt", {
                  time:
                    formatClockTime(slot.startTime, locale) ?? slot.startTime,
                })}
                className={buttonClasses({
                  variant: "secondary",
                  size: "sm",
                  className: "justify-center font-semibold",
                })}
                href={buildNewAppointmentHref(locale, {
                  date,
                  start: slot.startTime,
                  end: slot.endTime,
                })}
                key={`${slot.startTime}-${slot.endTime}`}
              >
                <CalendarPlus aria-hidden="true" className="size-4" />
                {formatClockTime(slot.startTime, locale) ?? slot.startTime}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
