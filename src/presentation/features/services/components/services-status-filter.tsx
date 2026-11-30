import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { ServiceStatusFilter } from "@/domain/entities/service";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

import { buildServicesHref } from "../lib/hrefs";

export async function ServicesStatusFilter({
  locale,
  status,
  search,
}: {
  locale: Locale;
  status: ServiceStatusFilter;
  search: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Services" });
  const options: { value: ServiceStatusFilter; label: string }[] = [
    { value: "all", label: t("filters.all") },
    { value: "active", label: t("status.active") },
    { value: "inactive", label: t("status.inactive") },
  ];

  return (
    <div
      aria-label={t("filters.statusLabel")}
      className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
      role="group"
    >
      {options.map((option) => {
        const isActive = option.value === status;

        return (
          <Link
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-semibold transition",
              isActive
                ? "bg-brand-50 text-brand-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-700",
            )}
            href={buildServicesHref(locale, {
              search,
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
