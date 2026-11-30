import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { invoiceIdSchema } from "@/application/validation/invoice";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Badge } from "@/presentation/components/ui/badge";
import { buttonClasses } from "@/presentation/components/ui/button";
import { InvoicePrintButton } from "@/presentation/features/invoices/components/invoice-print-button";
import {
  formatInvoiceDate,
  formatInvoiceMoney,
  formatInvoiceQuantity,
} from "@/presentation/features/invoices/lib/format";
import { buildInvoiceHref } from "@/presentation/features/invoices/lib/hrefs";
import { invoiceStatusVariant, paymentStatusVariant } from "@/presentation/features/invoices/lib/status";
import { requireDentist } from "@/presentation/server/auth";
import { loadInvoiceDetailPageData } from "@/presentation/server/invoices";

export const instant = false;

type InvoicePrintPageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export async function generateMetadata({
  params,
}: InvoicePrintPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Invoices.print" });

  return {
    title: t("title"),
    description: t("title"),
  };
}

export default async function InvoicePrintPage({
  params,
}: InvoicePrintPageProps) {
  const { locale, id } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  if (!invoiceIdSchema.safeParse(id).success) {
    notFound();
  }

  const result = await loadInvoiceDetailPageData(id);

  if (!result.ok) {
    if (result.error === "not_found") {
      notFound();
    }

    const t = await getTranslations({ locale, namespace: "Invoices" });

    return (
      <main className="mx-auto max-w-3xl p-6">
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${result.error}`)}
        </Alert>
      </main>
    );
  }

  const t = await getTranslations({ locale, namespace: "Invoices" });
  const tp = await getTranslations({ locale, namespace: "Invoices.print" });
  const { detail, settings } = result.value;
  const { invoice, items, balance, patient } = detail;
  const currencyCode =
    invoice.currencyCode ?? settings?.currencyCode ?? null;
  const money = (value: number) =>
    formatInvoiceMoney(value, locale, currencyCode);
  const clinicName =
    locale === "ar"
      ? (settings?.clinicNameAr ?? settings?.clinicNameEn)
      : (settings?.clinicNameEn ?? settings?.clinicNameAr);
  const clinicAddress =
    locale === "ar"
      ? (settings?.addressAr ?? settings?.addressEn)
      : (settings?.addressEn ?? settings?.addressAr);
  const watermark =
    invoice.status === "draft"
      ? tp("draftWatermark")
      : invoice.status === "void"
        ? tp("voidWatermark")
        : null;

  return (
    <main className="min-h-screen bg-slate-100 py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 print:hidden">
        <Link
          className={buttonClasses({ size: "sm", variant: "secondary" })}
          href={buildInvoiceHref(locale, invoice.id)}
        >
          <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
          {tp("back")}
        </Link>
        <InvoicePrintButton label={tp("printButton")} />
      </div>

      <article className="relative mx-auto max-w-[210mm] overflow-hidden bg-white p-8 shadow-soft print:max-w-none print:p-0 print:shadow-none">
        {watermark ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
          >
            <span className="rotate-[-24deg] text-5xl font-black tracking-widest text-slate-900/10 uppercase">
              {watermark}
            </span>
          </div>
        ) : null}

        <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            {clinicName ? (
              <p className="text-xl font-bold text-slate-900">{clinicName}</p>
            ) : null}
            {clinicAddress ? (
              <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
                {clinicAddress}
              </p>
            ) : null}
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              {settings?.phone ? (
                <span>
                  {tp("clinicPhone")}:{" "}
                  <span dir="ltr">{settings.phone}</span>
                </span>
              ) : null}
              {settings?.email ? (
                <span>
                  {tp("clinicEmail")}:{" "}
                  <span dir="ltr">{settings.email}</span>
                </span>
              ) : null}
            </div>
          </div>

          <div className="text-start sm:text-end">
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              {tp("title")}
            </h1>
            <p className="mt-1 text-sm font-semibold text-slate-700">
              {tp("invoiceNumber")}: {invoice.invoiceNumber ?? "—"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2 sm:justify-end">
              <Badge variant={invoiceStatusVariant(invoice.status)}>
                {t(`status.${invoice.status}`)}
              </Badge>
              <Badge variant={paymentStatusVariant(balance.paymentStatus)}>
                {t(`paymentStatus.${balance.paymentStatus}`)}
              </Badge>
            </div>
          </div>
        </header>

        <section className="grid gap-5 border-b border-slate-200 py-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
              {tp("patient")}
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {patient?.fullName ?? "—"}
            </p>
            {patient?.phone ? (
              <p className="mt-1 text-xs text-slate-500" dir="ltr">
                {tp("phone")}: {patient.phone}
              </p>
            ) : null}
          </div>
          <div className="sm:text-end">
            <p className="text-xs text-slate-500">
              {tp("issueDate")}:{" "}
              <span className="font-semibold text-slate-900">
                {formatInvoiceDate(invoice.issueDate, locale)}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {tp("dueDate")}:{" "}
              <span className="font-semibold text-slate-900">
                {formatInvoiceDate(invoice.dueDate, locale)}
              </span>
            </p>
          </div>
        </section>

        <section className="py-5">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-300 text-xs font-bold text-slate-600 uppercase">
                <th className="py-2 text-start">{tp("service")}</th>
                <th className="py-2 text-start">{tp("quantity")}</th>
                <th className="py-2 text-start">{tp("unitPrice")}</th>
                <th className="py-2 text-end">{tp("total")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr className="border-b border-slate-100" key={item.id}>
                  <td className="py-2.5 pe-3 font-medium text-slate-900">
                    {locale === "ar" ? item.nameAr : (item.nameEn || item.nameAr)}
                  </td>
                  <td className="py-2.5 pe-3 text-slate-600">
                    {formatInvoiceQuantity(item.quantityHundredths, locale)}
                  </td>
                  <td className="py-2.5 pe-3 text-slate-600">
                    {money(item.unitPriceMinor)}
                  </td>
                  <td className="py-2.5 text-end font-semibold text-slate-900">
                    {money(item.lineTotalMinor)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="flex flex-col gap-6 border-t border-slate-200 pt-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm text-xs leading-5 text-slate-500">
            {invoice.notes ? (
              <>
                <p className="font-bold text-slate-700">{tp("notes")}</p>
                <p className="mt-1 whitespace-pre-line">{invoice.notes}</p>
              </>
            ) : null}
            {invoice.status === "void" && invoice.voidReason ? (
              <p className="mt-3 text-rose-700">
                {t("detail.voidReason")}: {invoice.voidReason}
              </p>
            ) : null}
          </div>

          <dl className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">{tp("subtotal")}</dt>
              <dd className="font-semibold text-slate-900">
                {money(invoice.subtotalMinor)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">{tp("discount")}</dt>
              <dd className="font-semibold text-slate-900">
                {money(invoice.discountMinor)}
              </dd>
            </div>
            {settings?.taxEnabled || invoice.taxAmountMinor > 0 ? (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">{tp("tax")}</dt>
                <dd className="font-semibold text-slate-900">
                  {money(invoice.taxAmountMinor)}
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-4 border-t border-slate-300 pt-2">
              <dt className="font-bold text-slate-900">{tp("grandTotal")}</dt>
              <dd className="text-base font-black text-slate-900">
                {money(invoice.totalMinor)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">{tp("paid")}</dt>
              <dd className="font-semibold text-emerald-700">
                {money(balance.paidMinor)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">{tp("remaining")}</dt>
              <dd className="font-bold text-slate-900">
                {money(balance.remainingMinor)}
              </dd>
            </div>
          </dl>
        </section>

        <footer className="mt-8 border-t border-slate-200 pt-4 text-center text-xs text-slate-400">
          {tp("footer")}
        </footer>
      </article>
    </main>
  );
}
