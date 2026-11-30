import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type {
  InvoicePaymentStatusFilter,
  InvoiceStatusFilter,
} from "@/domain/entities/invoice";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

import { buildInvoicesListHref } from "../lib/hrefs";

export async function InvoicesFilters({
  locale,
  status,
  paymentStatus,
  search,
}: {
  locale: Locale;
  status: InvoiceStatusFilter;
  paymentStatus: InvoicePaymentStatusFilter;
  search: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Invoices" });

  const statusOptions: { value: InvoiceStatusFilter; label: string }[] = [
    { value: "all", label: t("filters.all") },
    { value: "draft", label: t("status.draft") },
    { value: "issued", label: t("status.issued") },
    { value: "void", label: t("status.void") },
  ];

  const paymentOptions: { value: InvoicePaymentStatusFilter; label: string }[] = [
    { value: "all", label: t("filters.all") },
    { value: "unpaid", label: t("paymentStatus.unpaid") },
    { value: "partially_paid", label: t("paymentStatus.partially_paid") },
    { value: "paid", label: t("paymentStatus.paid") },
    { value: "overdue", label: t("paymentStatus.overdue") },
  ];

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div
        aria-label={t("filters.statusLabel")}
        className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
        role="group"
      >
        {statusOptions.map((option) => {
          const isActive = option.value === status;

          return (
            <Link
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
                isActive
                  ? "bg-brand-50 text-brand-800"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
              )}
              href={buildInvoicesListHref(locale, {
                payment: paymentStatus,
                q: search,
                status: option.value,
              })}
              key={option.value}
            >
              {option.label}
            </Link>
          );
        })}
      </div>

      <div
        aria-label={t("filters.paymentLabel")}
        className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
        role="group"
      >
        {paymentOptions.map((option) => {
          const isActive = option.value === paymentStatus;

          return (
            <Link
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
                isActive
                  ? "bg-brand-50 text-brand-800"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
              )}
              href={buildInvoicesListHref(locale, {
                payment: option.value,
                q: search,
                status,
              })}
              key={option.value}
            >
              {option.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
