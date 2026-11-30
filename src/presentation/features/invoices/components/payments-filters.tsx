import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { PaymentStatusFilter } from "@/domain/entities/payment";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

import { buildPaymentsListHref } from "../lib/hrefs";

export async function PaymentsFilters({
  locale,
  status,
  search,
}: {
  locale: Locale;
  status: PaymentStatusFilter;
  search: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Payments" });

  const options: { value: PaymentStatusFilter; label: string }[] = [
    { value: "all", label: t("filters.all") },
    { value: "posted", label: t("status.posted") },
    { value: "reversed", label: t("status.reversed") },
  ];

  return (
    <div
      aria-label={t("filters.statusLabel")}
      className="flex flex-wrap gap-1 self-start rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
      role="group"
    >
      {options.map((option) => {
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
            href={buildPaymentsListHref(locale, {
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
  );
}
