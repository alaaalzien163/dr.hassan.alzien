import { Eye, Pencil } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { ServiceListItem } from "@/domain/entities/service";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import { buttonClasses } from "@/presentation/components/ui/button";

import {
  formatServiceDate,
  formatServicePrice,
  localizedServiceName,
} from "../lib/format";
import { buildServiceDetailsHref, buildServiceEditHref } from "../lib/hrefs";
import { serviceStatusBadgeVariant } from "../lib/status";
import { ServiceStatusControl } from "./service-status-control";

export async function ServicesListTable({
  locale,
  items,
  currencyCode,
  timeZone,
}: {
  locale: Locale;
  items: readonly ServiceListItem[];
  currencyCode: string | null;
  timeZone: string;
}) {
  const t = await getTranslations({ locale, namespace: "Services" });

  function priceLabel(item: ServiceListItem) {
    return formatServicePrice(item.defaultPriceMinor, currencyCode, locale);
  }

  function statusBadge(item: ServiceListItem) {
    return (
      <Badge variant={serviceStatusBadgeVariant(item.isActive)}>
        {item.isActive ? t("status.active") : t("status.inactive")}
      </Badge>
    );
  }

  function rowActions(item: ServiceListItem) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Link
          className={buttonClasses({ variant: "secondary", size: "sm" })}
          href={buildServiceDetailsHref(locale, item.id)}
        >
          <Eye aria-hidden="true" className="size-4" />
          {t("table.view")}
        </Link>
        <Link
          className={buttonClasses({ variant: "ghost", size: "sm" })}
          href={buildServiceEditHref(locale, item.id)}
        >
          <Pencil aria-hidden="true" className="size-4" />
          {t("table.edit")}
        </Link>
        <ServiceStatusControl
          isActive={item.isActive}
          locale={locale}
          serviceId={item.id}
          serviceName={localizedServiceName(item, locale)}
        />
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft md:block">
        <table className="w-full min-w-[860px] border-collapse text-start">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 text-start" scope="col">
                {t("table.service")}
              </th>
              <th className="px-4 py-3 text-start" scope="col">
                {t("table.price")}
              </th>
              <th className="px-4 py-3 text-start" scope="col">
                {t("table.status")}
              </th>
              <th className="px-4 py-3 text-start" scope="col">
                {t("table.updatedAt")}
              </th>
              <th className="px-4 py-3 text-end" scope="col">
                {t("table.actions")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr className="align-middle" key={item.id}>
                <td className="px-4 py-3">
                  <Link
                    className="font-semibold text-slate-900 hover:text-brand-700"
                    href={buildServiceDetailsHref(locale, item.id)}
                  >
                    {localizedServiceName(item, locale)}
                  </Link>
                  <p className="mt-0.5 max-w-[280px] truncate text-xs text-slate-500">
                    {locale === "ar" ? item.nameEn : item.nameAr}
                  </p>
                </td>
                <td className="px-4 py-3 text-sm font-medium text-slate-700">
                  {priceLabel(item) ?? "—"}
                </td>
                <td className="px-4 py-3">{statusBadge(item)}</td>
                <td className="px-4 py-3 text-sm text-slate-600">
                  {formatServiceDate(item.updatedAt, locale, timeZone) ?? "—"}
                </td>
                <td className="px-4 py-3">{rowActions(item)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {items.map((item) => (
          <li
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft"
            key={item.id}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  className="font-semibold text-slate-900 hover:text-brand-700"
                  href={buildServiceDetailsHref(locale, item.id)}
                >
                  {localizedServiceName(item, locale)}
                </Link>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {locale === "ar" ? item.nameEn : item.nameAr}
                </p>
              </div>
              {statusBadge(item)}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-xs text-slate-400">{t("table.price")}</dt>
                <dd className="font-medium text-slate-700">
                  {priceLabel(item) ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">{t("table.updatedAt")}</dt>
                <dd className="text-slate-600">
                  {formatServiceDate(item.updatedAt, locale, timeZone) ?? "—"}
                </dd>
              </div>
            </dl>
            <div className="mt-3 border-t border-slate-100 pt-3">
              {rowActions(item)}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
