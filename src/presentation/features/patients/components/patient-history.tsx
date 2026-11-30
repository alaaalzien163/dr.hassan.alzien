import { CalendarDays, Receipt } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type {
  PatientAppointment,
  PatientInvoice,
} from "@/domain/entities/patient";
import { localizePath, type Locale } from "@/i18n/config";
import { Badge, type BadgeVariant } from "@/presentation/components/ui/badge";

import {
  formatCalendarDate,
  formatDateTime,
  formatPatientAmount,
  formatTime,
} from "../lib/format";

function appointmentVariant(
  status: PatientAppointment["status"],
): BadgeVariant {
  switch (status) {
    case "confirmed":
      return "brand";
    case "completed":
      return "success";
    case "cancelled":
    case "no_show":
      return "warning";
    default:
      return "neutral";
  }
}

function invoiceVariant(status: PatientInvoice["status"]): BadgeVariant {
  switch (status) {
    case "issued":
      return "brand";
    case "void":
      return "warning";
    default:
      return "neutral";
  }
}

export async function PatientAppointmentHistory({
  locale,
  timeZone,
  appointments,
}: {
  locale: Locale;
  timeZone: string;
  appointments: readonly PatientAppointment[];
}) {
  const t = await getTranslations({ locale, namespace: "Patients" });

  if (appointments.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        {t("history.appointmentsEmpty")}
      </p>
    );
  }

  return (
    <div>
      <p className="mb-3 text-sm text-slate-500">
        {t("history.appointmentsDescription")}
      </p>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {appointments.map((appointment) => {
          const start = formatDateTime(appointment.startAt, locale, timeZone);
          const end = formatTime(appointment.endAt, locale, timeZone);

          return (
            <li
              className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
              key={appointment.id}
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <CalendarDays aria-hidden="true" className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {start && end
                      ? t("history.timeRange", { start, end })
                      : "—"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {appointment.reason
                      ? appointment.reason
                      : t("history.noReason")}
                  </p>
                </div>
              </div>
              <Badge variant={appointmentVariant(appointment.status)}>
                {t(`history.appointmentStatus.${appointment.status}`)}
              </Badge>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export async function PatientInvoiceHistory({
  locale,
  invoices,
  defaultCurrencyCode,
}: {
  locale: Locale;
  invoices: readonly PatientInvoice[];
  defaultCurrencyCode: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Patients" });

  if (invoices.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        {t("history.invoicesEmpty")}
      </p>
    );
  }

  return (
    <div>
      <p className="mb-3 text-sm text-slate-500">
        {t("history.invoicesDescription")}
      </p>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {invoices.map((invoice) => (
          <li
            className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
            key={invoice.id}
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <Receipt aria-hidden="true" className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  <Link
                    className="hover:text-brand-700 hover:underline"
                    href={localizePath(locale, `/invoices/${invoice.id}`)}
                  >
                    {invoice.invoiceNumber
                      ? t("history.invoiceNumber", {
                          number: invoice.invoiceNumber,
                        })
                      : t("history.noInvoiceNumber")}
                  </Link>
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {t("history.issueDate")}:{" "}
                  {formatCalendarDate(invoice.issueDate, locale) ?? "—"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-slate-800">
                {formatPatientAmount(
                  invoice.totalAmount,
                  invoice.currencyCode ?? defaultCurrencyCode,
                  locale,
                )}
              </span>
              <Badge variant={invoiceVariant(invoice.status)}>
                {t(`history.invoiceStatus.${invoice.status}`)}
              </Badge>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
