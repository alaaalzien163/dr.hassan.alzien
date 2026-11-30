import { FileText, ReceiptText } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { DashboardInvoice } from "@/domain/entities/dashboard-invoice";
import { isSupportedCurrency } from "@/domain/policies/dashboard";
import { localizePath, type Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/presentation/components/ui/card";

import {
  formatAmount,
  formatCalendarDate,
  invoiceStatusVariant,
  paymentStatusVariant,
} from "../format";

export interface DashboardRecentInvoicesProps {
  locale: Locale;
  clinicCurrency: string | null;
  invoices: readonly DashboardInvoice[];
}

const BALANCE_STATUSES = new Set([
  "paid",
  "overdue",
  "partially_paid",
  "unpaid",
]);

export async function DashboardRecentInvoices({
  locale,
  clinicCurrency,
  invoices,
}: DashboardRecentInvoicesProps) {
  const t = await getTranslations({ locale, namespace: "Dashboard" });

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{t("invoices.title")}</CardTitle>
            <CardDescription>{t("invoices.description")}</CardDescription>
          </div>
          <Link
            className="text-xs font-bold text-brand-700 underline-offset-4 hover:underline"
            href={localizePath(locale, "/invoices")}
          >
            {t("invoices.viewAll")}
          </Link>
        </div>
      </CardHeader>

      {invoices.length === 0 ? (
        <CardContent className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <FileText aria-hidden="true" className="size-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">
              {t("invoices.emptyTitle")}
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              {t("invoices.emptyDescription")}
            </p>
          </div>
        </CardContent>
      ) : (
        <CardContent className="flex-1 p-0">
          <ul className="divide-y divide-slate-100">
            {invoices.map((invoice) => {
              const currencyCode =
                invoice.currencyCode && isSupportedCurrency(invoice.currencyCode)
                  ? invoice.currencyCode
                  : clinicCurrency;
              const total = currencyCode
                ? formatAmount(invoice.totalAmount, currencyCode, locale)
                : null;
              const remaining = currencyCode
                ? formatAmount(invoice.remainingBalance, currencyCode, locale)
                : null;
              const showBalance =
                invoice.paymentStatus !== null &&
                BALANCE_STATUSES.has(invoice.paymentStatus);

              return (
                <li className="px-6 py-4 first:pt-2 last:pb-2" key={invoice.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                          <ReceiptText aria-hidden="true" className="size-4" />
                        </span>
                        <p className="text-sm font-bold text-slate-900">
                          <Link
                            className="hover:text-brand-700 hover:underline"
                            href={localizePath(locale, `/invoices/${invoice.id}`)}
                          >
                            {invoice.invoiceNumber ?? t("invoices.noNumber")}
                          </Link>
                        </p>
                        <Badge variant={invoiceStatusVariant(invoice.status)}>
                          {t(`statuses.invoice.${invoice.status}`)}
                        </Badge>
                        {showBalance && invoice.paymentStatus ? (
                          <Badge
                            variant={paymentStatusVariant(invoice.paymentStatus)}
                          >
                            {t(`statuses.payment.${invoice.paymentStatus}`)}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 ps-10 text-sm text-slate-500">
                        {invoice.patientName ?? t("invoices.patientUnknown")}
                      </p>
                    </div>

                    <div className="text-end">
                      <p className="text-sm font-bold text-slate-900">
                        {total ?? t("setup.amountUnavailable")}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {t("invoices.issueDate")}:{" "}
                        {formatCalendarDate(invoice.issueDate, locale)}
                      </p>
                      {showBalance ? (
                        <p className="mt-1 text-xs text-slate-500">
                          {t("invoices.remaining")}:{" "}
                          {remaining ?? t("setup.amountUnavailable")}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </CardContent>
      )}
    </Card>
  );
}
