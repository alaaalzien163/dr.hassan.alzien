import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { ServiceForm } from "@/presentation/features/services/components/service-form";
import { requireDentist } from "@/presentation/server/auth";
import { loadServiceFormOptions } from "@/presentation/server/services";

export const instant = false;

type NewServicePageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: NewServicePageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Services" });

  return {
    title: t("form.createTitle"),
    description: t("form.createDescription"),
  };
}

export default async function NewServicePage({ params }: NewServicePageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);
  const t = await getTranslations({ locale, namespace: "Services" });
  const options = await loadServiceFormOptions();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t("form.createTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {t("form.createDescription")}
        </p>
      </header>

      {options.ok ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
          <ServiceForm
            currencyCode={options.value.currencyCode}
            locale={locale}
            mode="create"
          />
        </div>
      ) : (
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${options.error}`)}
        </Alert>
      )}
    </div>
  );
}
