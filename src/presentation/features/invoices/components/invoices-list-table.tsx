import { Eye, Pencil } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { InvoiceListItem } from "@/domain/entities/invoice";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import { buttonClasses } from "@/presentation/components/ui/button";

import {
  formatInvoiceDate,
  formatInvoiceMoney,
} from "../lib/format";
import { buildInvoiceEditHref, buildInvoiceHref } from "../lib/hrefs";
import { invoiceStatusVariant, paymentStatusVariant } from "../lib/status";

export async function InvoicesListTable({
  locale,
  items,
  currencyCode,
}: {
  locale: Locale;
  items: readonly InvoiceListItem[];
  currencyCode: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Invoices" });

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[62rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-start text-xs font-bold tracking-wide text-slate-500 uppercase">
            <th className="px-4 py-3 text-start">{t("table.number")}</th>
            <th className="px-4 py-3 text-start">{t("table.patient")}</th>
            <th className="px-4 py-3 text-start">{t("table.status")}</th>
            <th className="px-4 py-3 text-start">{t("table.payment")}</th>
            <th className="px-4 py-3 text-start">{t("table.issueDate")}</th>
            <th className="px-4 py-3 text-start">{t("table.dueDate")}</th>
            <th className="px-4 py-3 text-start">{t("table.total")}</th>
            <th className="px-4 py-3 text-start">{t("table.remaining")}</th>
            <th className="px-4 py-3 text-end">{t("table.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const currency = item.currencyCode ?? currencyCode;

            return (
              <tr
                className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
                key={item.id}
              >
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {item.invoiceNumber ?? t("status.draft")}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">
                    {item.patientName ?? "—"}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={invoiceStatusVariant(item.status)}>
                    {t(`status.${item.status}`)}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={paymentStatusVariant(item.paymentStatus)}>
                    {t(`paymentStatus.${item.paymentStatus}`)}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {formatInvoiceDate(item.issueDate, locale)}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {formatInvoiceDate(item.dueDate, locale)}
                </td>
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {formatInvoiceMoney(item.totalMinor, locale, currency)}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {formatInvoiceMoney(item.remainingMinor, locale, currency)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      className={buttonClasses({
                        size: "sm",
                        variant: "secondary",
                      })}
                      href={buildInvoiceHref(locale, item.id)}
                    >
                      <Eye aria-hidden="true" className="size-4" />
                      {t("table.view")}
                    </Link>
                    {item.status === "draft" ? (
                      <Link
                        className={buttonClasses({
                          size: "sm",
                          variant: "ghost",
                        })}
                        href={buildInvoiceEditHref(locale, item.id)}
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                        {t("table.edit")}
                      </Link>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
