import { Construction } from "lucide-react";
import { getTranslations } from "next-intl/server";

import type { Locale } from "@/i18n/config";
import { Card } from "@/presentation/components/ui/card";

export interface ModulePlaceholderProps {
  locale: Locale;
  /** Translation key inside the `Navigation` namespace. */
  moduleKey:
    | "appointments"
    | "patients"
    | "services"
    | "invoices"
    | "reports"
    | "settings";
}

/**
 * Honest placeholder for modules whose database schema is not approved yet.
 * It shows no numbers, no sample records, and no fake charts.
 */
export async function ModulePlaceholder({
  locale,
  moduleKey,
}: ModulePlaceholderProps) {
  const navigation = await getTranslations({
    locale,
    namespace: "Navigation",
  });
  const common = await getTranslations({ locale, namespace: "Common" });

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {navigation(moduleKey)}
        </h1>
        <p className="text-sm text-slate-500">
          {common("modulePlannedSubtitle")}
        </p>
      </header>

      <Card className="flex flex-col items-start gap-4 p-7">
        <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <Construction aria-hidden="true" className="size-5" />
        </span>
        <div className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {common("modulePlannedTitle")}
          </h2>
          <p className="max-w-2xl text-sm leading-7 text-slate-600">
            {common("modulePlannedBody")}
          </p>
        </div>
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500">
          {common("modulePlannedNote")}
        </p>
      </Card>
    </div>
  );
}
