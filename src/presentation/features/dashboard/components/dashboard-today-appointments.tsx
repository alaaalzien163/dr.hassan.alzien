import { CalendarX2, Clock } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { DashboardAppointment } from "@/domain/entities/dashboard-appointment";
import { localizePath, type Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/presentation/components/ui/card";

import {
  appointmentStatusVariant,
  formatClinicTime,
} from "../format";

export interface DashboardTodayAppointmentsProps {
  locale: Locale;
  timeZone: string;
  appointments: readonly DashboardAppointment[];
}

export async function DashboardTodayAppointments({
  locale,
  timeZone,
  appointments,
}: DashboardTodayAppointmentsProps) {
  const t = await getTranslations({ locale, namespace: "Dashboard" });

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{t("today.title")}</CardTitle>
            <CardDescription>{t("today.description")}</CardDescription>
          </div>
          <Link
            className="text-xs font-bold text-brand-700 underline-offset-4 hover:underline"
            href={localizePath(locale, "/appointments")}
          >
            {t("today.viewAll")}
          </Link>
        </div>
      </CardHeader>

      {appointments.length === 0 ? (
        <CardContent className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <CalendarX2 aria-hidden="true" className="size-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">
              {t("today.emptyTitle")}
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              {t("today.emptyDescription")}
            </p>
          </div>
        </CardContent>
      ) : (
        <CardContent className="flex-1 p-0">
          <ul className="divide-y divide-slate-100">
            {appointments.map((appointment) => (
              <li
                className="flex items-start gap-3 px-6 py-4 first:pt-2 last:pb-2"
                key={appointment.id}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Clock aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">
                      {appointment.patientName ?? t("today.patientUnknown")}
                    </p>
                    <Badge
                      variant={appointmentStatusVariant(appointment.status)}
                    >
                      {t(`statuses.appointment.${appointment.status}`)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {t("today.timeRange", {
                      start: formatClinicTime(
                        appointment.startAt,
                        locale,
                        timeZone,
                      ),
                      end: formatClinicTime(
                        appointment.endAt,
                        locale,
                        timeZone,
                      ),
                    })}
                  </p>
                  {appointment.reason ? (
                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      {appointment.reason}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      )}
    </Card>
  );
}
