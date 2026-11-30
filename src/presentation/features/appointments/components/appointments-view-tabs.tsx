import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { AppointmentStatus, AppointmentView } from "@/domain/entities/appointment";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

import { buildAppointmentsHref } from "../lib/hrefs";

const VIEWS: readonly AppointmentView[] = ["day", "week", "list"];

export async function AppointmentsViewTabs({
  locale,
  view,
  date,
  from,
  to,
  status,
  search,
}: {
  locale: Locale;
  view: AppointmentView;
  date: string;
  from: string | null;
  to: string | null;
  status: AppointmentStatus | null;
  search: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Appointments" });

  return (
    <div
      aria-label={t("views.label")}
      className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
      role="group"
    >
      {VIEWS.map((option) => {
        const isActive = option === view;

        return (
          <Link
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-semibold transition",
              isActive
                ? "bg-brand-50 text-brand-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-700",
            )}
            href={buildAppointmentsHref(locale, {
              view: option,
              date,
              from,
              to,
              status,
              search,
            })}
            key={option}
          >
            {t(`views.${option}`)}
          </Link>
        );
      })}
    </div>
  );
}
