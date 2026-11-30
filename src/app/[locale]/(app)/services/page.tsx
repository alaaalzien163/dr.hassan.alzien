import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { parseServiceListParams } from "@/application/validation/service";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { buttonClasses } from "@/presentation/components/ui/button";
import { ServicesEmptyState } from "@/presentation/features/services/components/services-empty-state";
import { ServicesListTable } from "@/presentation/features/services/components/services-list-table";
import { ServicesPagination } from "@/presentation/features/services/components/services-pagination";
import { ServicesSearch } from "@/presentation/features/services/components/services-search";
import { ServicesStatusFilter } from "@/presentation/features/services/components/services-status-filter";
import { formatServiceCount } from "@/presentation/features/services/lib/format";
import { buildServicesHref } from "@/presentation/features/services/lib/hrefs";
import { requireDentist } from "@/presentation/server/auth";
import { loadServicesListPageData } from "@/presentation/server/services";

export const instant = false;

type ServicesPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: ServicesPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Services" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function ServicesPage({
  params,
  searchParams,
}: ServicesPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  const t = await getTranslations({ locale, namespace: "Services" });
  const query = parseServiceListParams(await searchParams);
  const result = await loadServicesListPageData(query);

  if (!result.ok) {
    return (
      <div className="space-y-6">
        <PageHeader
          description={t("description")}
          locale={locale}
          title={t("title")}
        />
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
      buildServicesHref(locale, {
        search: data.search,
        status: data.status,
        page: totalPages,
      }),
    );
  }

  const hasSearch = Boolean(data.search);
  const emptyTitle = hasSearch
    ? t("empty.searchTitle")
    : data.status === "inactive"
      ? t("empty.inactiveTitle")
      : data.status === "active"
        ? t("empty.activeTitle")
        : t("empty.allTitle");
  const emptyDescription = hasSearch
    ? t("empty.searchDescription")
    : data.status === "inactive"
      ? t("empty.inactiveDescription")
      : data.status === "active"
        ? t("empty.activeDescription")
        : t("empty.allDescription");

  return (
    <div className="space-y-6">
      <PageHeader
        activeTotal={formatServiceCount(data.activeTotal, locale)}
        description={t("description")}
        locale={locale}
        title={t("title")}
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-sm">
          <ServicesSearch initialValue={data.search ?? ""} />
        </div>
        <ServicesStatusFilter
          locale={locale}
          search={data.search}
          status={data.status}
        />
      </div>

      {data.items.length === 0 ? (
        <ServicesEmptyState
          action={
            hasSearch || data.status !== "all"
              ? undefined
              : {
                  href: `/${locale}/services/new`,
                  label: t("addService"),
                }
          }
          description={emptyDescription}
          title={emptyTitle}
        />
      ) : (
        <>
          <ServicesListTable
            currencyCode={data.currencyCode}
            items={data.items}
            locale={locale}
            timeZone={data.timeZone}
          />
          <ServicesPagination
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
  const t = await getTranslations({ locale, namespace: "Services" });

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
        href={`/${locale}/services/new`}
      >
        <Plus aria-hidden="true" className="size-4" />
        {t("addService")}
      </Link>
    </header>
  );
}
