import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { PatientStatus } from "@/domain/entities/patient";
import type { Locale } from "@/i18n/config";
import { buttonClasses } from "@/presentation/components/ui/button";
import { cn } from "@/lib/cn";

import { formatCount } from "../lib/format";
import { buildPatientsHref } from "../lib/hrefs";

export async function PatientsPagination({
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
  status: PatientStatus;
}) {
  const t = await getTranslations({ locale, namespace: "Patients" });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-500">
        {t("pagination.summary", {
          from: formatCount(from, locale),
          to: formatCount(to, locale),
          total: formatCount(total, locale),
        })}
      </p>

      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link
            className={buttonClasses({ variant: "secondary", size: "sm" })}
            href={buildPatientsHref(locale, {
              search,
              status,
              page: page - 1,
            })}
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
            href={buildPatientsHref(locale, {
              search,
              status,
              page: page + 1,
            })}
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
