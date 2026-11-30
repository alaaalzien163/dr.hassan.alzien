import { Settings } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { DashboardCurrency } from "@/application/use-cases/dashboard/get-dashboard.use-case";
import { localizePath, type Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";

export interface DashboardCurrencyNoticeProps {
  locale: Locale;
  currency: DashboardCurrency;
}

/**
 * Missing or invalid currency never produces a guessed symbol. The amounts are
 * rendered as a neutral placeholder and this notice points to the fix.
 */
export async function DashboardCurrencyNotice({
  locale,
  currency,
}: DashboardCurrencyNoticeProps) {
  if (!currency.issue) {
    return null;
  }

  const t = await getTranslations({ locale, namespace: "Dashboard" });
  const invalid = currency.issue === "invalid";

  return (
    <Alert
      title={
        invalid ? t("setup.currencyInvalidTitle") : t("setup.currencyTitle")
      }
      variant="warning"
    >
      <p>
        {invalid ? t("setup.currencyInvalidBody") : t("setup.currencyBody")}
      </p>
      <Link
        className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold underline underline-offset-4"
        href={`${localizePath(locale, "/settings")}#regional`}
      >
        <Settings aria-hidden="true" className="size-3.5" />
        {t("setup.currencyAction")}
      </Link>
    </Alert>
  );
}
