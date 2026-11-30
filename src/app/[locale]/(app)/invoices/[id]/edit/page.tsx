import { ArrowLeft, Eye } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { invoiceIdSchema } from "@/application/validation/invoice";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { buttonClasses } from "@/presentation/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/presentation/components/ui/card";
import { InvoiceDiscountForm } from "@/presentation/features/invoices/components/invoice-discount-form";
import { InvoiceItemsEditor } from "@/presentation/features/invoices/components/invoice-items-editor";
import { InvoiceMetadataForm } from "@/presentation/features/invoices/components/invoice-metadata-form";
import { InvoiceTotals } from "@/presentation/features/invoices/components/invoice-totals";
import { IssueInvoiceDialog } from "@/presentation/features/invoices/components/issue-invoice-dialog";
import {
  buildInvoiceHref,
  buildInvoicesHref,
} from "@/presentation/features/invoices/lib/hrefs";
import { requireDentist } from "@/presentation/server/auth";
import { loadInvoiceEditorPageData } from "@/presentation/server/invoices";

export const instant = false;

type InvoiceEditorPageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export async function generateMetadata({
  params,
}: InvoiceEditorPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Invoices.editor" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function InvoiceEditorPage({
  params,
}: InvoiceEditorPageProps) {
  const { locale, id } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  if (!invoiceIdSchema.safeParse(id).success) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Invoices" });
  const result = await loadInvoiceEditorPageData(id);

  if (!result.ok) {
    if (result.error === "not_found") {
      notFound();
    }

    return (
      <div className="space-y-4">
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  const data = result.value;

  if (data.detail.invoice.status !== "draft") {
    redirect(buildInvoiceHref(locale, id));
  }

  const currencyCode =
    data.detail.invoice.currencyCode ?? data.settings?.currencyCode ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"
          href={buildInvoicesHref(locale)}
        >
          <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
          {t("backToList")}
        </Link>
        <Link
          className={buttonClasses({ size: "sm", variant: "secondary" })}
          href={buildInvoiceHref(locale, id)}
        >
          <Eye aria-hidden="true" className="size-4" />
          {t("detail.title")}
        </Link>
      </div>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t("editor.title")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            {t("editor.description")}
          </p>
        </div>
        <IssueInvoiceDialog
          defaultCurrencyCode={data.settings?.currencyCode ?? null}
          detail={data.detail}
          locale={locale}
        />
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("editor.itemsTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              <InvoiceItemsEditor
                balance={data.detail.balance}
                currencyCode={currencyCode}
                invoiceId={id}
                items={data.detail.items}
                locale={locale}
                services={data.services}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("editor.metadataTitle")}</CardTitle>
              <CardDescription>
                {t("editor.metadataDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <InvoiceMetadataForm
                invoice={data.detail.invoice}
                locale={locale}
              />
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("editor.summaryTitle")}</CardTitle>
              {!data.settings?.currencyCode ? (
                <CardDescription>{t("editor.currencyUnset")}</CardDescription>
              ) : null}
            </CardHeader>
            <CardContent>
              <InvoiceTotals
                currencyCode={currencyCode}
                discountMinor={data.detail.invoice.discountMinor}
                locale={locale}
                paidMinor={data.detail.balance.paidMinor}
                remainingMinor={data.detail.balance.remainingMinor}
                subtotalMinor={data.detail.invoice.subtotalMinor}
                taxAmountMinor={data.detail.invoice.taxAmountMinor}
                taxEnabled={data.settings?.taxEnabled ?? false}
                taxRatePercent={data.detail.invoice.taxRatePercent}
                totalMinor={data.detail.invoice.totalMinor}
              />
              {!data.settings?.taxEnabled ? (
                <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  {t("editor.taxDisabled")}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("editor.discountTitle")}</CardTitle>
              <CardDescription>
                {t("editor.discountDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <InvoiceDiscountForm
                discountMinor={data.detail.invoice.discountMinor}
                invoiceId={id}
                locale={locale}
              />
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
