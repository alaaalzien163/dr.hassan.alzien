import { getTranslations } from "next-intl/server";

import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";

/** Read-only in this release: taxes stay disabled and are not calculated. */
export async function TaxSettingsCard({
  locale,
  settings,
}: {
  locale: Locale;
  settings: ClinicSettings;
}) {
  const t = await getTranslations({ locale, namespace: "Settings" });

  return (
    <div className="space-y-4">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
          <dt className="text-xs font-semibold text-slate-500">
            {t("tax.status")}
          </dt>
          <dd className="mt-2">
            <Badge variant={settings.taxEnabled ? "success" : "neutral"}>
              {settings.taxEnabled ? t("tax.enabled") : t("tax.disabled")}
            </Badge>
          </dd>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
          <dt className="text-xs font-semibold text-slate-500">
            {t("tax.rate")}
          </dt>
          <dd className="mt-2 text-lg font-bold text-slate-900" dir="ltr">
            {settings.taxRate}%
          </dd>
        </div>
      </dl>

      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-900">
        {t("tax.disabledNote")}
      </p>
    </div>
  );
}
