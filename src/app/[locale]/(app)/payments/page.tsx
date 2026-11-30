import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { parsePaymentListParams } from "@/application/validation/invoice";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { PaymentsFilters } from "@/presentation/features/invoices/components/payments-filters";
import { PaymentsListTable } from "@/presentation/features/invoices/components/payments-list-table";
import { PaymentsPagination } from "@/presentation/features/invoices/components/payments-pagination";
import { PaymentsSearch } from "@/presentation/features/invoices/components/payments-search";
import { buildPaymentsListHref } from "@/presentation/features/invoices/lib/hrefs";
import { requireDentist } from "@/presentation/server/auth";
import { loadPaymentsListPageData } from "@/presentation/server/invoices";

export const instant = false;

type PaymentsPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: PaymentsPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Payments" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function PaymentsPage({
  params,
  searchParams,
}: PaymentsPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  const t = await getTranslations({ locale, namespace: "Payments" });
  const query = parsePaymentListParams(await searchParams);
  const result = await loadPaymentsListPageData(query);

  if (!result.ok) {
    const tBilling = await getTranslations({ locale, namespace: "Invoices" });

    return (
      <div className="space-y-6">
        <PaymentsHeader count={undefined} locale={locale} title={t("title")} />
        <Alert title={tBilling("errors.loadFailed")} variant="error">
          {tBilling(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  const data = result.value;
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  if (data.page > totalPages) {
    redirect(
      buildPaymentsListHref(locale, {
        q: query.search,
        page: totalPages,
        status: query.status,
      }),
    );
  }

  const hasSearch = Boolean(query.search);
  const hasFilters = query.status !== "all" || hasSearch;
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
      <PaymentsHeader count={data.total} locale={locale} title={t("title")} />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-md">
          <PaymentsSearch initialValue={query.search ?? ""} />
        </div>
        <PaymentsFilters
          locale={locale}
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
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
          <PaymentsListTable
            defaultCurrencyCode={data.settings?.currencyCode ?? null}
            items={data.items}
            locale={locale}
            timeZone={data.settings?.timeZone ?? "UTC"}
          />
          <PaymentsPagination
            locale={locale}
            page={data.page}
            pageSize={data.pageSize}
            search={query.search}
            status={query.status}
            total={data.total}
          />
        </div>
      )}
    </div>
  );
}

async function PaymentsHeader({
  locale,
  title,
  count,
}: {
  locale: "ar" | "en";
  title: string;
  count?: number;
}) {
  const t = await getTranslations({ locale, namespace: "Payments" });

  return (
    <header>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        {count !== undefined ? (
          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
            {t("countLabel", { count })}
          </span>
        ) : null}
      </div>
      <p className="mt-1 max-w-2xl text-sm text-slate-500">
        {t("description")}
      </p>
    </header>
  );
}
