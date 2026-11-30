import { notFound } from "next/navigation";

import { isLocale } from "@/i18n/config";
import { ModulePlaceholder } from "@/presentation/components/layout/module-placeholder";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export default async function ReportsPage({ params }: PageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return <ModulePlaceholder locale={locale} moduleKey="reports" />;
}
