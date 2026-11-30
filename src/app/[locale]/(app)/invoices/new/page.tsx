import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Card, CardContent, CardHeader } from "@/presentation/components/ui/card";
import { CreateInvoiceForm } from "@/presentation/features/invoices/components/create-invoice-form";
import { buildInvoicesHref } from "@/presentation/features/invoices/lib/hrefs";
import { requireDentist } from "@/presentation/server/auth";
import { loadInvoiceSettings } from "@/presentation/server/invoices";

export const instant = false;

type NewInvoicePageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: NewInvoicePageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Invoices.new" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function NewInvoicePage({ params }: NewInvoicePageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  const t = await getTranslations({ locale, namespace: "Invoices" });
  const result = await loadInvoiceSettings();

  if (!result.ok) {
    return (
      <div className="space-y-4">
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  const timeZone = result.value?.timeZone ?? "UTC";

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

      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t("new.title")}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          {t("new.description")}
        </p>
      </header>

      <Card className="mx-auto max-w-3xl">
        <CardHeader className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-slate-900">{t("new.patient")}</h2>
        </CardHeader>
        <CardContent className="pt-5">
          <CreateInvoiceForm locale={locale} timeZone={timeZone} />
        </CardContent>
      </Card>
    </div>
  );
}
