import { getTranslations } from "next-intl/server";

import type { DashboardData } from "@/application/use-cases/dashboard/get-dashboard.use-case";
import type { Locale } from "@/i18n/config";

import { formatClinicDateTime } from "../format";
import { DashboardCurrencyNotice } from "./dashboard-currency-notice";
// import { DashboardFinancialOverview } from "./dashboard-financial-overview";
import { DashboardKpiGrid } from "./dashboard-kpi-grid";
import { DashboardRecentInvoices } from "./dashboard-recent-invoices";
// import { DashboardTodayAppointments } from "./dashboard-today-appointments";
import { DashboardUpcomingAppointments } from "./dashboard-upcoming-appointments";

export interface DashboardContentProps {
  locale: Locale;
  data: DashboardData;
}

export async function DashboardContent({
  locale,
  data,
}: DashboardContentProps) {
  const t = await getTranslations({ locale, namespace: "Dashboard" });

  return (
    <div className="space-y-6">
      <DashboardCurrencyNotice currency={data.currency} locale={locale} />

      <p className="text-xs font-medium text-slate-400">
        {t("asOf", {
          time: formatClinicDateTime(
            data.summary.asOf,
            locale,
            data.timeZone,
          ),
        })}
      </p>

      <DashboardKpiGrid data={data} locale={locale} />

      {/* <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <DashboardTodayAppointments
          appointments={data.todayAppointments}
          locale={locale}
          timeZone={data.timeZone}
        />
        <DashboardFinancialOverview data={data} locale={locale} />
      </div> */}

      <div className="grid gap-6 xl:grid-cols-2">
        <DashboardUpcomingAppointments
          appointments={data.upcomingAppointments}
          locale={locale}
          timeZone={data.timeZone}
        />
        <DashboardRecentInvoices
          clinicCurrency={data.currency.code}
          invoices={data.recentInvoices}
          locale={locale}
        />
      </div>
    </div>
  );
}
