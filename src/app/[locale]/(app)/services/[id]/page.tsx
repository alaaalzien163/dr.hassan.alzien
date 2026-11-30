import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { serviceIdSchema } from "@/application/validation/service";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { ServiceDetails } from "@/presentation/features/services/components/service-details";
import { requireDentist } from "@/presentation/server/auth";
import { loadServiceDetailsPageData } from "@/presentation/server/services";

export const instant = false;

type ServiceDetailsPageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export async function generateMetadata({
  params,
}: ServiceDetailsPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Services" });

  return {
    title: t("details.pageTitle"),
    description: t("description"),
  };
}

export default async function ServiceDetailsPage({
  params,
}: ServiceDetailsPageProps) {
  const { locale, id } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  if (!serviceIdSchema.safeParse(id).success) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Services" });
  const result = await loadServiceDetailsPageData(id);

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

  return (
    <ServiceDetails
      currencyCode={result.value.currencyCode}
      locale={locale}
      service={result.value.service}
      timeZone={result.value.timeZone}
    />
  );
}
