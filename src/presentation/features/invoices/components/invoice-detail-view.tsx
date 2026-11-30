import {
  ArrowLeft,
  CalendarDays,
  FileText,
  Pencil,
  Printer,
  ReceiptText,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { InvoiceDetail } from "@/domain/entities/invoice";
import type { Payment } from "@/domain/entities/payment";
import {
  canEditInvoice,
  canIssueInvoice,
  canRecordPayment,
  canReversePayment,
  canVoidInvoiceWithBalance,
} from "@/domain/policies/invoice";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Badge } from "@/presentation/components/ui/badge";
import { buttonClasses } from "@/presentation/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/presentation/components/ui/card";

import {
  formatInvoiceCount,
  formatInvoiceDate,
  formatInvoiceDateTime,
  formatInvoiceMoney,
  formatInvoiceQuantity,
} from "../lib/format";
import {
  buildInvoiceEditHref,
  buildInvoicePrintHref,
  buildInvoicesHref,
} from "../lib/hrefs";
import {
  invoiceStatusVariant,
  paymentStatusVariant,
  transactionStatusVariant,
} from "../lib/status";
import { InvoiceTotals } from "./invoice-totals";
import { IssueInvoiceDialog } from "./issue-invoice-dialog";
import { RecordPaymentDialog } from "./record-payment-dialog";
import { ReversePaymentDialog } from "./reverse-payment-dialog";
import { VoidInvoiceDialog } from "./void-invoice-dialog";

export async function InvoiceDetailView({
  locale,
  detail,
  payments,
  timeZone,
  taxEnabled,
  defaultCurrencyCode,
}: {
  locale: Locale;
  detail: InvoiceDetail;
  payments: readonly Payment[];
  timeZone: string;
  taxEnabled: boolean;
  defaultCurrencyCode: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Invoices" });
  const td = await getTranslations({ locale, namespace: "Invoices.detail" });
  const te = await getTranslations({ locale, namespace: "Invoices.editor" });
  const tp = await getTranslations({ locale, namespace: "Payments" });
  const { invoice, items, balance, patient } = detail;
  const currencyCode = invoice.currencyCode ?? defaultCurrencyCode;
  const money = (value: number) =>
    formatInvoiceMoney(value, locale, currencyCode);

  return (
    <div className="space-y-6">
      <div>
        <Link
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"
          href={buildInvoicesHref(locale)}
        >
          <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
          {t("backToList")}
        </Link>
      </div>

      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {invoice.invoiceNumber ?? td("title")}
            </h1>
            <Badge variant={invoiceStatusVariant(invoice.status)}>
              {t(`status.${invoice.status}`)}
            </Badge>
            <Badge variant={paymentStatusVariant(balance.paymentStatus)}>
              {t(`paymentStatus.${balance.paymentStatus}`)}
            </Badge>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            {td("description")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canEditInvoice(invoice) ? (
            <Link
              className={buttonClasses({ size: "md", variant: "secondary" })}
              href={buildInvoiceEditHref(locale, invoice.id)}
            >
              <Pencil aria-hidden="true" className="size-4" />
              {td("edit")}
            </Link>
          ) : null}
          <Link
            className={buttonClasses({ size: "md", variant: "secondary" })}
            href={buildInvoicePrintHref(locale, invoice.id)}
          >
            <Printer aria-hidden="true" className="size-4" />
            {td("print")}
          </Link>
          {canIssueInvoice(invoice) ? (
            <IssueInvoiceDialog
              defaultCurrencyCode={defaultCurrencyCode}
              detail={detail}
              locale={locale}
            />
          ) : null}
          {invoice.status !== "void" ? (
            <VoidInvoiceDialog
              blocked={!canVoidInvoiceWithBalance(invoice, balance)}
              invoiceId={invoice.id}
              locale={locale}
            />
          ) : null}
        </div>
      </header>

      {invoice.status === "void" ? (
        <Alert variant="warning">{td("voidedNotice")}</Alert>
      ) : null}

      {invoice.status === "issued" ? (
        <Alert variant="info">{td("lockedIssued")}</Alert>
      ) : null}

      {invoice.status === "void" && invoice.voidReason ? (
        <Alert title={td("voidReason")} variant="warning">
          <p>{invoice.voidReason}</p>
          {invoice.voidedAt ? (
            <p className="mt-1 text-xs">
              {td("voidedAt")}:{" "}
              {formatInvoiceDateTime(invoice.voidedAt, locale, timeZone)}
            </p>
          ) : null}
        </Alert>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>{td("items")}</CardTitle>
                  <CardDescription>{te("itemsDescription")}</CardDescription>
                </div>
                <Badge variant="brand">
                  {formatInvoiceCount(items.length, locale)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0 pt-4">
              {items.length === 0 ? (
                <p className="px-6 pb-6 text-sm text-slate-500">
                  {te("emptyItems")}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[40rem] border-collapse text-sm">
                    <thead>
                      <tr className="border-y border-slate-100 text-xs font-bold tracking-wide text-slate-500 uppercase">
                        <th className="px-6 py-3 text-start">{td("itemService")}</th>
                        <th className="px-6 py-3 text-start">{td("itemQuantity")}</th>
                        <th className="px-6 py-3 text-start">{td("itemUnitPrice")}</th>
                        <th className="px-6 py-3 text-end">{td("itemLineTotal")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => (
                        <tr
                          className="border-b border-slate-50 last:border-0"
                          key={item.id}
                        >
                          <td className="px-6 py-3 font-medium text-slate-900">
                            {locale === "ar"
                              ? item.nameAr
                              : (item.nameEn || item.nameAr)}
                          </td>
                          <td className="px-6 py-3 text-slate-600">
                            {formatInvoiceQuantity(
                              item.quantityHundredths,
                              locale,
                            )}
                          </td>
                          <td className="px-6 py-3 text-slate-600">
                            {money(item.unitPriceMinor)}
                          </td>
                          <td className="px-6 py-3 text-end font-semibold text-slate-900">
                            {money(item.lineTotalMinor)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle>{td("payments")}</CardTitle>
                  <CardDescription>{tp("description")}</CardDescription>
                </div>
                {canRecordPayment(invoice, balance) ? (
                  <RecordPaymentDialog
                    currencyCode={currencyCode}
                    invoiceId={invoice.id}
                    locale={locale}
                    remainingMinor={balance.remainingMinor}
                  />
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="p-0 pt-4">
              {payments.length === 0 ? (
                <p className="px-6 pb-6 text-sm text-slate-500">
                  {td("noPayments")}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 border-t border-slate-100">
                  {payments.map((payment) => (
                    <li className="px-6 py-4" key={payment.id}>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                            <ReceiptText aria-hidden="true" className="size-4" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {money(payment.amountMinor)}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {formatInvoiceDateTime(
                                payment.paymentDate,
                                locale,
                                timeZone,
                              )}
                            </p>
                            {payment.notes ? (
                              <p className="mt-1 text-xs text-slate-500">
                                {payment.notes}
                              </p>
                            ) : null}
                            {payment.reversedAt ? (
                              <p className="mt-1 text-xs text-rose-700">
                                {td("reversedAt")}:{" "}
                                {formatInvoiceDateTime(
                                  payment.reversedAt,
                                  locale,
                                  timeZone,
                                )}
                                {payment.reversalReason
                                  ? ` — ${payment.reversalReason}`
                                  : ""}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={transactionStatusVariant(payment.status)}>
                            {tp(`status.${payment.status}`)}
                          </Badge>
                          {canReversePayment(payment.status) &&
                          invoice.status !== "void" ? (
                            <ReversePaymentDialog
                              invoiceId={invoice.id}
                              label={td("reverse")}
                              locale={locale}
                              paymentId={payment.id}
                            />
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{td("summary")}</CardTitle>
            </CardHeader>
            <CardContent>
              <InvoiceTotals
                currencyCode={currencyCode}
                discountMinor={invoice.discountMinor}
                locale={locale}
                paidMinor={balance.paidMinor}
                remainingMinor={balance.remainingMinor}
                subtotalMinor={invoice.subtotalMinor}
                taxAmountMinor={invoice.taxAmountMinor}
                taxEnabled={taxEnabled}
                taxRatePercent={invoice.taxRatePercent}
                totalMinor={invoice.totalMinor}
              />
              {invoice.notes ? (
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                    {td("notes")}
                  </p>
                  <p className="mt-2 text-sm leading-6 whitespace-pre-line text-slate-700">
                    {invoice.notes}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{td("patient")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  <UserRound aria-hidden="true" className="size-4" />
                </span>
                <div>
                  {patient ? (
                    <Link
                      className="font-semibold text-slate-900 hover:text-brand-700"
                      href={`/${locale}/patients/${patient.id}`}
                    >
                      {patient.fullName}
                    </Link>
                  ) : (
                    <p className="font-semibold text-slate-900">—</p>
                  )}
                  {patient?.phone ? (
                    <p className="mt-0.5 text-xs text-slate-500" dir="ltr">
                      {patient.phone}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-start gap-3 border-t border-slate-100 pt-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                  <CalendarDays aria-hidden="true" className="size-4" />
                </span>
                <div className="space-y-1">
                  <p className="text-slate-500">
                    {td("issueDate")}:{" "}
                    <span className="font-medium text-slate-900">
                      {formatInvoiceDate(invoice.issueDate, locale)}
                    </span>
                  </p>
                  <p className="text-slate-500">
                    {td("dueDate")}:{" "}
                    <span className="font-medium text-slate-900">
                      {formatInvoiceDate(invoice.dueDate, locale)}
                    </span>
                  </p>
                </div>
              </div>
              {invoice.appointmentId ? (
                <div className="flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <FileText aria-hidden="true" className="size-4" />
                  <Link
                    className="font-semibold text-brand-700 hover:underline"
                    href={`/${locale}/appointments/${invoice.appointmentId}`}
                  >
                    {t("new.appointment")}
                  </Link>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
