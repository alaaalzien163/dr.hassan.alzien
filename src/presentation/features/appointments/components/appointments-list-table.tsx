import { Eye } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { AppointmentListItem } from "@/domain/entities/appointment";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import { buttonClasses } from "@/presentation/components/ui/button";

import { formatDateShort, formatTimeShort } from "../lib/format";
import {
  buildAppointmentDetailsHref,
  buildPatientProfileHref,
} from "../lib/hrefs";
import { statusBadgeVariant } from "../lib/status";

export async function AppointmentsListTable({
  locale,
  items,
  timeZone,
}: {
  locale: Locale;
  items: readonly AppointmentListItem[];
  timeZone: string;
}) {
  const t = await getTranslations({ locale, namespace: "Appointments" });

  return (
    <div
      aria-label={t("a11y.listTable")}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"
    >
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50/80">
            <tr>
              {[
                t("list.table.patient"),
                t("list.table.date"),
                t("list.table.start"),
                t("list.table.end"),
                t("list.table.status"),
                t("list.table.reason"),
                t("list.table.actions"),
              ].map((label) => (
                <th
                  className="whitespace-nowrap px-4 py-3 text-start text-xs font-semibold uppercase tracking-wide text-slate-500"
                  key={label}
                  scope="col"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((appointment) => (
              <tr className="align-top" key={appointment.id}>
                <td className="px-4 py-3">
                  <Link
                    className="font-semibold text-slate-900 transition hover:text-brand-700"
                    href={buildPatientProfileHref(locale, appointment.patientId)}
                  >
                    {appointment.patientName}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500" dir="ltr">
                    {appointment.patientPhone}
                  </p>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                  {formatDateShort(appointment.startAt, locale, timeZone) ?? "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                  {formatTimeShort(appointment.startAt, locale, timeZone) ?? "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                  {formatTimeShort(appointment.endAt, locale, timeZone) ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={statusBadgeVariant(appointment.status)}>
                    {t(`status.${appointment.status}`)}
                  </Badge>
                </td>
                <td className="max-w-64 px-4 py-3 text-slate-600">
                  {appointment.reason ?? (
                    <span className="text-slate-400">
                      {t("list.noReason")}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Link
                    className={buttonClasses({
                      variant: "secondary",
                      size: "sm",
                    })}
                    href={buildAppointmentDetailsHref(locale, appointment.id)}
                  >
                    <Eye aria-hidden="true" className="size-4" />
                    {t("list.table.view")}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
