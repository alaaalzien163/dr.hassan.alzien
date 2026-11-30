import { UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { parsePatientListParams } from "@/application/validation/patient";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { buttonClasses } from "@/presentation/components/ui/button";
import { PatientsEmptyState } from "@/presentation/features/patients/components/patients-empty-state";
import { PatientsPagination } from "@/presentation/features/patients/components/patients-pagination";
import { PatientsSearch } from "@/presentation/features/patients/components/patients-search";
import { PatientsStatusFilter } from "@/presentation/features/patients/components/patients-status-filter";
import { PatientsTable } from "@/presentation/features/patients/components/patients-table";
import { buildPatientsHref } from "@/presentation/features/patients/lib/hrefs";
import { formatCount } from "@/presentation/features/patients/lib/format";
import { requireDentist } from "@/presentation/server/auth";
import { loadPatientsListPageData } from "@/presentation/server/patients";

export const instant = false;

type PatientsPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: PatientsPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Patients" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function PatientsPage({
  params,
  searchParams,
}: PatientsPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  const t = await getTranslations({ locale, namespace: "Patients" });
  const query = parsePatientListParams(await searchParams);
  const result = await loadPatientsListPageData(query);

  if (!result.ok) {
    return (
      <div className="space-y-6">
        <PageHeader locale={locale} title={t("title")} description={t("description")} />
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  const data = result.value;
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  // Out-of-range pages (including page=999) resolve to the last real page.
  if (data.page > totalPages) {
    redirect(
      buildPatientsHref(locale, {
        search: data.search,
        status: data.status,
        page: totalPages,
      }),
    );
  }

  const hasSearch = Boolean(data.search);
  const emptyTitle = hasSearch
    ? t("empty.searchTitle")
    : data.status === "archived"
      ? t("empty.archivedTitle")
      : t("empty.activeTitle");
  const emptyDescription = hasSearch
    ? t("empty.searchDescription")
    : data.status === "archived"
      ? t("empty.archivedDescription")
      : t("empty.activeDescription");

  return (
    <div className="space-y-6">
      <PageHeader
        activeTotal={formatCount(data.activeTotal, locale)}
        description={t("description")}
        locale={locale}
        title={t("title")}
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-sm">
          <PatientsSearch initialValue={data.search ?? ""} />
        </div>
        <PatientsStatusFilter
          locale={locale}
          search={data.search}
          status={data.status}
        />
      </div>

      {data.items.length === 0 ? (
        <PatientsEmptyState
          action={
            hasSearch || data.status === "archived"
              ? undefined
              : {
                  href: `/${locale}/patients/new`,
                  label: t("addPatient"),
                }
          }
          description={emptyDescription}
          title={emptyTitle}
        />
      ) : (
        <>
          <PatientsTable
            items={data.items}
            locale={locale}
            photoUrls={data.photoUrls}
          />
          <PatientsPagination
            locale={locale}
            page={data.page}
            pageSize={data.pageSize}
            search={data.search}
            status={data.status}
            total={data.total}
          />
        </>
      )}
    </div>
  );
}

async function PageHeader({
  locale,
  title,
  description,
  activeTotal,
}: {
  locale: "ar" | "en";
  title: string;
  description: string;
  activeTotal?: string;
}) {
  const t = await getTranslations({ locale, namespace: "Patients" });

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          {activeTotal ? (
            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
              {t("counts.activeTotal", { count: activeTotal })}
            </span>
          ) : null}
        </div>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>
      </div>

      <Link
        className={buttonClasses({ variant: "primary", size: "md" })}
        href={`/${locale}/patients/new`}
      >
        <UserPlus aria-hidden="true" className="size-4" />
        {t("addPatient")}
      </Link>
    </header>
  );
}
