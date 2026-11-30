import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { AppointmentStatus } from "@/domain/entities/appointment";
import type { Locale } from "@/i18n/config";
import { buttonClasses } from "@/presentation/components/ui/button";
import { cn } from "@/lib/cn";

import { formatCount } from "../lib/format";
import { buildAppointmentsHref } from "../lib/hrefs";

export async function AppointmentsPagination({
  locale,
  page,
  pageSize,
  total,
  from,
  to,
  status,
  search,
}: {
  locale: Locale;
  page: number;
  pageSize: number;
  total: number;
  from: string | null;
  to: string | null;
  status: AppointmentStatus | null;
  search: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Appointments" });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const input = { view: "list" as const, from, to, status, search };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-500">
        {t("pagination.summary", {
          from: formatCount(first, locale),
          to: formatCount(last, locale),
          total: formatCount(total, locale),
        })}
      </p>

      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link
            className={buttonClasses({ variant: "secondary", size: "sm" })}
            href={buildAppointmentsHref(locale, { ...input, page: page - 1 })}
          >
            {t("pagination.previous")}
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={cn(
              buttonClasses({ variant: "secondary", size: "sm" }),
              "pointer-events-none opacity-50",
            )}
          >
            {t("pagination.previous")}
          </span>
        )}

        <span className="px-1 text-sm font-medium text-slate-600">
          {t("pagination.pageOf", {
            page: formatCount(page, locale),
            total: formatCount(totalPages, locale),
          })}
        </span>

        {page < totalPages ? (
          <Link
            className={buttonClasses({ variant: "secondary", size: "sm" })}
            href={buildAppointmentsHref(locale, { ...input, page: page + 1 })}
          >
            {t("pagination.next")}
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={cn(
              buttonClasses({ variant: "secondary", size: "sm" }),
              "pointer-events-none opacity-50",
            )}
          >
            {t("pagination.next")}
          </span>
        )}
      </div>
    </div>
  );
}
