import { getTranslations } from "next-intl/server";

import type { DashboardPageErrorCode } from "@/presentation/server/dashboard";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";

import { DashboardRefreshButton } from "./dashboard-refresh-button";

export interface DashboardErrorStateProps {
  locale: Locale;
  code: DashboardPageErrorCode;
}

export async function DashboardErrorState({
  locale,
  code,
}: DashboardErrorStateProps) {
  const t = await getTranslations({ locale, namespace: "Dashboard" });

  return (
    <div className="space-y-4">
      <Alert title={t("errors.title")} variant="error">
        {t(`errors.${code}`)}
      </Alert>
      <DashboardRefreshButton />
    </div>
  );
}
