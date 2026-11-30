import { CalendarPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { parseAppointmentListParams } from "@/application/validation/appointment";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { buttonClasses } from "@/presentation/components/ui/button";
import { AppointmentsDayView } from "@/presentation/features/appointments/components/appointments-day-view";
import { AppointmentsEmptyState } from "@/presentation/features/appointments/components/appointments-empty-state";
import { AppointmentsFilters } from "@/presentation/features/appointments/components/appointments-filters";
import { AppointmentsListTable } from "@/presentation/features/appointments/components/appointments-list-table";
import { AppointmentsPagination } from "@/presentation/features/appointments/components/appointments-pagination";
import { AppointmentsToolbar } from "@/presentation/features/appointments/components/appointments-toolbar";
import { AppointmentsViewTabs } from "@/presentation/features/appointments/components/appointments-view-tabs";
import { AppointmentsWeekView } from "@/presentation/features/appointments/components/appointments-week-view";
import { buildAppointmentsHref } from "@/presentation/features/appointments/lib/hrefs";
import { requireDentist } from "@/presentation/server/auth";
import { loadAppointmentsPageData } from "@/presentation/server/appointments";

export const instant = false;

type AppointmentsPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: AppointmentsPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Appointments" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function AppointmentsPage({
  params,
  searchParams,
}: AppointmentsPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  const t = await getTranslations({ locale, namespace: "Appointments" });
  const query = parseAppointmentListParams(await searchParams);
  const result = await loadAppointmentsPageData(query);

  if (!result.ok) {
    return (
      <div className="space-y-6">
        <PageHeader locale={locale} />
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  const data = result.value;
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  // Out-of-range pages resolve to the last real page instead of an empty table.
  if (data.view === "list" && data.page > totalPages) {
    redirect(
      buildAppointmentsHref(locale, {
        view: "list",
        from: data.from,
        to: data.to,
        status: data.status,
        search: data.search,
        page: totalPages,
      }),
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader locale={locale} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <AppointmentsViewTabs
          date={data.date}
          from={data.from}
          locale={locale}
          search={data.search}
          status={data.status}
          to={data.to}
          view={data.view}
        />
      </div>

      {data.view === "list" ? (
        <>
          <AppointmentsFilters
            from={data.from}
            locale={locale}
            search={data.search}
            status={data.status}
            to={data.to}
          />

          {data.items.length === 0 ? (
            <AppointmentsEmptyState
              action={{
                href: `/${locale}/appointments/new`,
                label: t("addAppointment"),
              }}
              description={t("list.emptyDescription")}
              title={t("list.emptyTitle")}
            />
          ) : (
            <>
              <AppointmentsListTable
                items={data.items}
                locale={locale}
                timeZone={data.timeZone}
              />
              <AppointmentsPagination
                from={data.from}
                locale={locale}
                page={data.page}
                pageSize={data.pageSize}
                search={data.search}
                status={data.status}
                to={data.to}
                total={data.total}
              />
            </>
          )}
        </>
      ) : (
        <>
          <AppointmentsToolbar
            date={data.date}
            from={data.from}
            locale={locale}
            search={data.search}
            status={data.status}
            to={data.to}
            today={data.today}
            view={data.view}
            weekStart={data.weekStart}
          />

          {data.view === "day" ? (
            <AppointmentsDayView
              date={data.date}
              items={data.items}
              locale={locale}
              timeZone={data.timeZone}
              workingHours={data.workingHours}
            />
          ) : (
            <AppointmentsWeekView
              items={data.items}
              locale={locale}
              timeZone={data.timeZone}
              weekStart={data.weekStart}
              workingHours={data.workingHours}
            />
          )}
        </>
      )}
    </div>
  );
}

async function PageHeader({ locale }: { locale: "ar" | "en" }) {
  const t = await getTranslations({ locale, namespace: "Appointments" });

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t("title")}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          {t("description")}
        </p>
      </div>

      <Link
        className={buttonClasses({ variant: "primary", size: "md" })}
        href={`/${locale}/appointments/new`}
      >
        <CalendarPlus aria-hidden="true" className="size-4" />
        {t("addAppointment")}
      </Link>
    </header>
  );
}
