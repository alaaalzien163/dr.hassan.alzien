import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Receipt,
  TrendingUp,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { getTranslations } from "next-intl/server";

import type { DashboardData } from "@/application/use-cases/dashboard/get-dashboard.use-case";
import type { Locale } from "@/i18n/config";
import {
  Card,
  CardContent,
} from "@/presentation/components/ui/card";

import { formatAmount, formatCount } from "../format";

export interface DashboardKpiGridProps {
  locale: Locale;
  data: DashboardData;
}

interface KpiItem {
  key: string;
  icon: LucideIcon;
  value: string;
}

export async function DashboardKpiGrid({
  locale,
  data,
}: DashboardKpiGridProps) {
  const t = await getTranslations({ locale, namespace: "Dashboard" });
  const { summary, currency } = data;
  const money = (value: number) =>
    currency.code ? formatAmount(value, currency.code, locale) : null;

  const items: KpiItem[] = [
    // {
    //   key: "todayAppointments",
    //   icon: CalendarDays,
    //   value: formatCount(summary.todayAppointments, locale),
    // },
    {
      key: "completedToday",
      icon: CalendarCheck,
      value: formatCount(summary.completedAppointmentsToday, locale),
    },
    {
      key: "upcomingAppointments",
      icon: CalendarClock,
      value: formatCount(summary.upcomingAppointments, locale),
    },
    // {
    //   key: "activePatients",
    //   icon: Users,
    //   value: formatCount(summary.activePatients, locale),
    // },
    {
      key: "revenueToday",
      icon: Wallet,
      value: money(summary.revenueToday) ?? t("setup.amountUnavailable"),
    },
    {
      key: "revenueThisMonth",
      icon: TrendingUp,
      value: money(summary.revenueThisMonth) ?? t("setup.amountUnavailable"),
    },
    {
      key: "outstandingBalance",
      icon: Receipt,
      value: money(summary.outstandingBalance) ?? t("setup.amountUnavailable"),
    },
  ];

  return (
    <section aria-label={t("kpi.title")}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map(({ key, icon: Icon, value }) => (
          <Card key={key}>
            <CardContent className="flex items-start justify-between gap-4 p-5">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-500">
                  {t(`kpi.${key}`)}
                </p>
                <p className="mt-2 text-xl font-bold tracking-tight break-words text-slate-900 sm:text-2xl">
                  {value}
                </p>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon aria-hidden="true" className="size-5" />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
