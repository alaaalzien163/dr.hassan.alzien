import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type {
  AppointmentStatus,
  AppointmentView,
} from "@/domain/entities/appointment";
import { addDaysToDateOnly } from "@/domain/policies/clinic-time";
import type { Locale } from "@/i18n/config";
import { buttonClasses } from "@/presentation/components/ui/button";

import { formatDateHeading, formatDateOnlyShort } from "../lib/format";
import { buildAppointmentsHref } from "../lib/hrefs";

export async function AppointmentsToolbar({
  locale,
  view,
  date,
  today,
  weekStart,
  from,
  to,
  status,
  search,
}: {
  locale: Locale;
  view: AppointmentView;
  date: string;
  today: string;
  weekStart: string;
  from: string | null;
  to: string | null;
  status: AppointmentStatus | null;
  search: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Appointments" });
  const isListView = view === "list";
  const step = view === "week" ? 7 : 1;
  const weekEnd = addDaysToDateOnly(weekStart, 6);

  const heading = isListView
    ? t("list.heading")
    : view === "week"
      ? `${formatDateOnlyShort(weekStart, locale) ?? weekStart} – ${
          formatDateOnlyShort(weekEnd, locale) ?? weekEnd
        }`
      : (formatDateHeading(date, locale) ?? date);

  const navInput = { view, from, to, status, search };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        {!isListView ? (
          <>
            <Link
              aria-label={t("navigation.previous")}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
              href={buildAppointmentsHref(locale, {
                ...navInput,
                date: addDaysToDateOnly(date, -step),
              })}
            >
              <ChevronLeft
                aria-hidden="true"
                className="size-4 rtl:rotate-180"
              />
              {t("navigation.previous")}
            </Link>
            <Link
              className={buttonClasses({ variant: "secondary", size: "sm" })}
              href={buildAppointmentsHref(locale, {
                ...navInput,
                date: today,
              })}
            >
              {t("navigation.today")}
            </Link>
            <Link
              aria-label={t("navigation.next")}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
              href={buildAppointmentsHref(locale, {
                ...navInput,
                date: addDaysToDateOnly(date, step),
              })}
            >
              {t("navigation.next")}
              <ChevronRight
                aria-hidden="true"
                className="size-4 rtl:rotate-180"
              />
            </Link>
          </>
        ) : null}
        <h2 className="text-base font-bold text-slate-900 lg:ms-2">{heading}</h2>
      </div>
    </div>
  );
}
