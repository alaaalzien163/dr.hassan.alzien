import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { invoiceIdSchema } from "@/application/validation/invoice";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { InvoiceDetailView } from "@/presentation/features/invoices/components/invoice-detail-view";
import { requireDentist } from "@/presentation/server/auth";
import { loadInvoiceDetailPageData } from "@/presentation/server/invoices";

export const instant = false;

type InvoiceDetailsPageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export async function generateMetadata({
  params,
}: InvoiceDetailsPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Invoices" });

  return {
    title: t("detail.title"),
    description: t("detail.description"),
  };
}

export default async function InvoiceDetailsPage({
  params,
}: InvoiceDetailsPageProps) {
  const { locale, id } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  if (!invoiceIdSchema.safeParse(id).success) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Invoices" });
  const result = await loadInvoiceDetailPageData(id);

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

  return (
    <InvoiceDetailView
      defaultCurrencyCode={data.settings?.currencyCode ?? null}
      detail={data.detail}
      locale={locale}
      payments={data.payments}
      taxEnabled={data.settings?.taxEnabled ?? false}
      timeZone={data.settings?.timeZone ?? "UTC"}
    />
  );
}
