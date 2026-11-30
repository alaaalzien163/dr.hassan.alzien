import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { parseInvoiceListParams } from "@/application/validation/invoice";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { buttonClasses } from "@/presentation/components/ui/button";
import { InvoicesFilters } from "@/presentation/features/invoices/components/invoices-filters";
import { InvoicesListTable } from "@/presentation/features/invoices/components/invoices-list-table";
import { InvoicesPagination } from "@/presentation/features/invoices/components/invoices-pagination";
import { InvoicesSearch } from "@/presentation/features/invoices/components/invoices-search";
import { buildInvoicesListHref, buildNewInvoiceHref } from "@/presentation/features/invoices/lib/hrefs";
import { requireDentist } from "@/presentation/server/auth";
import { loadInvoicesListPageData } from "@/presentation/server/invoices";

export const instant = false;

type InvoicesPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: InvoicesPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Invoices" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function InvoicesPage({
  params,
  searchParams,
}: InvoicesPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  const t = await getTranslations({ locale, namespace: "Invoices" });
  const query = parseInvoiceListParams(await searchParams);
  const result = await loadInvoicesListPageData(query);

  if (!result.ok) {
    return (
      <div className="space-y-6">
        <InvoicesHeader locale={locale} title={t("title")} />
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  const data = result.value;
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  if (data.page > totalPages) {
    redirect(
      buildInvoicesListHref(locale, {
        payment: query.paymentStatus,
        q: query.search,
        page: totalPages,
        status: query.status,
      }),
    );
  }

  const hasSearch = Boolean(query.search);
  const hasFilters =
    query.status !== "all" || query.paymentStatus !== "all" || hasSearch;
  const emptyTitle = hasSearch
    ? t("empty.searchTitle")
    : hasFilters
      ? t("empty.filteredTitle")
      : t("empty.allTitle");
  const emptyDescription = hasSearch
    ? t("empty.searchDescription")
    : hasFilters
      ? t("empty.filteredDescription")
      : t("empty.allDescription");

  return (
    <div className="space-y-6">
      <InvoicesHeader
        count={data.total}
        locale={locale}
        title={t("title")}
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
        <div className="w-full sm:max-w-md">
          <InvoicesSearch initialValue={query.search ?? ""} />
        </div>
        <InvoicesFilters
          locale={locale}
          paymentStatus={query.paymentStatus}
          search={query.search}
          status={query.status}
        />
      </div>

      {data.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
          <p className="text-base font-bold text-slate-900">{emptyTitle}</p>
          <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
            {emptyDescription}
          </p>
          {!hasFilters ? (
            <Link
              className={buttonClasses({ className: "mt-4", size: "md" })}
              href={buildNewInvoiceHref(locale)}
            >
              <Plus aria-hidden="true" className="size-4" />
              {t("addInvoice")}
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
          <InvoicesListTable
            currencyCode={data.settings?.currencyCode ?? null}
            items={data.items}
            locale={locale}
          />
          <InvoicesPagination
            locale={locale}
            page={data.page}
            pageSize={data.pageSize}
            paymentStatus={query.paymentStatus}
            search={query.search}
            status={query.status}
            total={data.total}
          />
        </div>
      )}
    </div>
  );
}

async function InvoicesHeader({
  locale,
  title,
  count,
}: {
  locale: "ar" | "en";
  title: string;
  count?: number;
}) {
  const t = await getTranslations({ locale, namespace: "Invoices" });

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          {count !== undefined ? (
            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
              {t("counts.total", { count })}
            </span>
          ) : null}
        </div>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          {t("description")}
        </p>
      </div>

      <Link
        className={buttonClasses({ size: "md", variant: "primary" })}
        href={buildNewInvoiceHref(locale)}
      >
        <Plus aria-hidden="true" className="size-4" />
        {t("addInvoice")}
      </Link>
    </header>
  );
}
