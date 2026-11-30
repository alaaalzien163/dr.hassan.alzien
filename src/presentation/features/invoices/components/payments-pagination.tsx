import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { PaymentStatusFilter } from "@/domain/entities/payment";
import type { Locale } from "@/i18n/config";
import { buttonClasses } from "@/presentation/components/ui/button";

import { buildPaymentsListHref } from "../lib/hrefs";

export async function PaymentsPagination({
  locale,
  page,
  pageSize,
  total,
  search,
  status,
}: {
  locale: Locale;
  page: number;
  pageSize: number;
  total: number;
  search: string | null;
  status: PaymentStatusFilter;
}) {
  const t = await getTranslations({ locale, namespace: "Payments" });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-500">
        {t("pagination.summary", { from, to, total })}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link
            className={buttonClasses({ size: "sm", variant: "secondary" })}
            href={buildPaymentsListHref(locale, {
              page: page - 1,
              q: search,
              status,
            })}
          >
            {t("pagination.previous")}
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={buttonClasses({
              className: "pointer-events-none opacity-50",
              size: "sm",
              variant: "secondary",
            })}
          >
            {t("pagination.previous")}
          </span>
        )}
        <span className="px-1 text-xs font-medium text-slate-500">
          {t("pagination.pageOf", { page, total: totalPages })}
        </span>
        {page < totalPages ? (
          <Link
            className={buttonClasses({ size: "sm", variant: "secondary" })}
            href={buildPaymentsListHref(locale, {
              page: page + 1,
              q: search,
              status,
            })}
          >
            {t("pagination.next")}
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={buttonClasses({
              className: "pointer-events-none opacity-50",
              size: "sm",
              variant: "secondary",
            })}
          >
            {t("pagination.next")}
          </span>
        )}
      </div>
    </div>
  );
}
