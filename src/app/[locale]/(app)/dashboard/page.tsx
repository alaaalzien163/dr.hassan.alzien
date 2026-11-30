import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { isLocale } from "@/i18n/config";
import { DashboardContent } from "@/presentation/features/dashboard/components/dashboard-content";
import { DashboardErrorState } from "@/presentation/features/dashboard/components/dashboard-error-state";
import { DashboardRefreshButton } from "@/presentation/features/dashboard/components/dashboard-refresh-button";
import { DashboardTimezoneSetup } from "@/presentation/features/dashboard/components/dashboard-timezone-setup";
import { requireDentist } from "@/presentation/server/auth";
import { loadDashboardPageData } from "@/presentation/server/dashboard";

export const instant = false;

type DashboardPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: DashboardPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Dashboard" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function DashboardPage({ params }: DashboardPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  // The layout already guards this route; the page repeats the check so the
  // dashboard data can never load without an authenticated dentist.
  const user = await requireDentist(locale);
  const t = await getTranslations({ locale, namespace: "Dashboard" });
  const result = await loadDashboardPageData();

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm font-semibold text-slate-700">
            {t("welcomeTitle", { name: user.displayName })}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {t("welcomeDescription")}
          </p>
        </div>
        <DashboardRefreshButton />
      </header>

      {result.status === "timezone_required" ? (
        <DashboardTimezoneSetup locale={locale} />
      ) : null}

      {result.status === "error" ? (
        <DashboardErrorState code={result.code} locale={locale} />
      ) : null}

      {result.status === "ready" ? (
        <DashboardContent data={result.data} locale={locale} />
      ) : null}
    </div>
  );
}
