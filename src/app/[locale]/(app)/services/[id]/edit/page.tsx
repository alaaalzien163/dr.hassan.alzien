import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { serviceIdSchema } from "@/application/validation/service";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { ServiceForm } from "@/presentation/features/services/components/service-form";
import { requireDentist } from "@/presentation/server/auth";
import { loadServiceEditPageData } from "@/presentation/server/services";

export const instant = false;

type EditServicePageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export async function generateMetadata({
  params,
}: EditServicePageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Services" });

  return {
    title: t("form.editTitle"),
    description: t("form.editDescription"),
  };
}

export default async function EditServicePage({
  params,
}: EditServicePageProps) {
  const { locale, id } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  if (!serviceIdSchema.safeParse(id).success) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Services" });
  const result = await loadServiceEditPageData(id);

  if (!result.ok) {
    if (result.error === "not_found") {
      notFound();
    }

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t("form.editTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t("form.editDescription")}</p>
      </header>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
        <ServiceForm
          currencyCode={result.value.currencyCode}
          locale={locale}
          mode="edit"
          service={result.value.service}
        />
      </div>
    </div>
  );
}
