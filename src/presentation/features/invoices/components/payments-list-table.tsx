import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { PaymentListItem } from "@/domain/entities/payment";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import { buttonClasses } from "@/presentation/components/ui/button";

import { formatInvoiceDateTime, formatInvoiceMoney } from "../lib/format";
import { buildInvoiceHref } from "../lib/hrefs";
import { transactionStatusVariant } from "../lib/status";
import { ReversePaymentDialog } from "./reverse-payment-dialog";

export async function PaymentsListTable({
  locale,
  items,
  timeZone,
  defaultCurrencyCode,
}: {
  locale: Locale;
  items: readonly PaymentListItem[];
  timeZone: string;
  defaultCurrencyCode: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Payments" });
  const tDetail = await getTranslations({
    locale,
    namespace: "Invoices.detail",
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[58rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs font-bold tracking-wide text-slate-500 uppercase">
            <th className="px-4 py-3 text-start">{t("table.date")}</th>
            <th className="px-4 py-3 text-start">{t("table.invoice")}</th>
            <th className="px-4 py-3 text-start">{t("table.patient")}</th>
            <th className="px-4 py-3 text-start">{t("table.amount")}</th>
            <th className="px-4 py-3 text-start">{t("table.status")}</th>
            <th className="px-4 py-3 text-start">{t("table.notes")}</th>
            <th className="px-4 py-3 text-end">{t("table.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((payment) => (
            <tr
              className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
              key={payment.id}
            >
              <td className="px-4 py-3 text-slate-600">
                {formatInvoiceDateTime(payment.paymentDate, locale, timeZone)}
              </td>
              <td className="px-4 py-3">
                <Link
                  className="font-semibold text-brand-700 hover:underline"
                  href={buildInvoiceHref(locale, payment.invoiceId)}
                >
                  {payment.invoiceNumber ?? "—"}
                </Link>
              </td>
              <td className="px-4 py-3 text-slate-700">
                {payment.patientName ?? "—"}
              </td>
              <td className="px-4 py-3 font-semibold text-slate-900">
                {formatInvoiceMoney(
                  payment.amountMinor,
                  locale,
                  payment.currencyCode ?? defaultCurrencyCode,
                )}
              </td>
              <td className="px-4 py-3">
                <Badge variant={transactionStatusVariant(payment.status)}>
                  {t(`status.${payment.status}`)}
                </Badge>
              </td>
              <td className="max-w-[16rem] px-4 py-3 text-slate-600">
                {payment.reversalReason ? (
                  <span className="text-rose-700">
                    {t("table.reversedReason")}: {payment.reversalReason}
                  </span>
                ) : (
                  (payment.notes ?? "—")
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-2">
                  <Link
                    className={buttonClasses({
                      size: "sm",
                      variant: "secondary",
                    })}
                    href={buildInvoiceHref(locale, payment.invoiceId)}
                  >
                    <ExternalLink aria-hidden="true" className="size-4" />
                    {t("table.viewInvoice")}
                  </Link>
                  {payment.status === "posted" ? (
                    <ReversePaymentDialog
                      invoiceId={payment.invoiceId}
                      label={tDetail("reverse")}
                      locale={locale}
                      paymentId={payment.id}
                    />
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
