import {
  Receipt,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { getTranslations } from "next-intl/server";

import type { DashboardData } from "@/application/use-cases/dashboard/get-dashboard.use-case";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/presentation/components/ui/card";

import { formatAmount } from "../format";

export interface DashboardFinancialOverviewProps {
  locale: Locale;
  data: DashboardData;
}

interface FinancialMetric {
  key: string;
  icon: LucideIcon;
  value: number;
}

export async function DashboardFinancialOverview({
  locale,
  data,
}: DashboardFinancialOverviewProps) {
  const t = await getTranslations({ locale, namespace: "Dashboard" });
  const { summary, currency } = data;

  const metrics: FinancialMetric[] = [
    {
      key: "collectedToday",
      icon: Wallet,
      value: summary.revenueToday,
    },
    {
      key: "collectedThisMonth",
      icon: TrendingUp,
      value: summary.revenueThisMonth,
    },
    {
      key: "outstanding",
      icon: Receipt,
      value: summary.outstandingBalance,
    },
  ];

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>{t("financial.title")}</CardTitle>
            <CardDescription>{t("financial.description")}</CardDescription>
          </div>
          {currency.code ? (
            <Badge variant="brand">{currency.code}</Badge>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        {metrics.map(({ key, icon: Icon, value }) => {
          const formatted = currency.code
            ? formatAmount(value, currency.code, locale)
            : null;

          return (
            <div
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/60 p-4"
              key={key}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-700 ring-1 ring-slate-200">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <p className="text-sm font-medium text-slate-600">
                  {t(`financial.${key}`)}
                </p>
              </div>
              <p className="text-end text-base font-bold break-words text-slate-900">
                {formatted ?? t("setup.amountUnavailable")}
              </p>
            </div>
          );
        })}

        <p className="mt-auto border-t border-slate-100 pt-3 text-xs leading-5 text-slate-400">
          {t("financial.note")}
        </p>
      </CardContent>
    </Card>
  );
}
