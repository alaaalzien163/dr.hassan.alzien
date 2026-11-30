import { CalendarClock, Settings } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { localizePath, type Locale } from "@/i18n/config";
import { buttonClasses } from "@/presentation/components/ui/button";
import { Card, CardContent } from "@/presentation/components/ui/card";

export interface DashboardTimezoneSetupProps {
  locale: Locale;
}

/**
 * Shown when `clinic_settings.time_zone` is missing or invalid. The dashboard
 * never calls `get_dashboard_summary()` and never falls back to UTC in this
 * state.
 */
export async function DashboardTimezoneSetup({
  locale,
}: DashboardTimezoneSetupProps) {
  const t = await getTranslations({ locale, namespace: "Dashboard" });

  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <CalendarClock aria-hidden="true" className="size-6" />
        </span>
        <div className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">
            {t("setup.timezoneTitle")}
          </h2>
          <p className="mx-auto max-w-xl text-sm leading-6 text-slate-500">
            {t("setup.timezoneBody")}
          </p>
        </div>
        <Link
          className={buttonClasses({ variant: "primary", size: "md" })}
          href={`${localizePath(locale, "/settings")}#regional`}
        >
          <Settings aria-hidden="true" className="size-4" />
          {t("setup.timezoneAction")}
        </Link>
      </CardContent>
    </Card>
  );
}
