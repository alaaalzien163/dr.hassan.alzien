import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { GeneralSettingsForm } from "@/presentation/features/settings/components/general-settings-form";
import { InvoiceSettingsForm } from "@/presentation/features/settings/components/invoice-settings-form";
import { LanguageSettingsForm } from "@/presentation/features/settings/components/language-settings-form";
import { LogoSettingsForm } from "@/presentation/features/settings/components/logo-settings-form";
import { RegionalSettingsForm } from "@/presentation/features/settings/components/regional-settings-form";
import { SettingsSection } from "@/presentation/features/settings/components/settings-section";
import { TaxSettingsCard } from "@/presentation/features/settings/components/tax-settings-card";
import { WorkingHoursEditor } from "@/presentation/features/settings/components/working-hours-editor";
import { requireDentist } from "@/presentation/server/auth";
import { loadClinicSettingsPageData } from "@/presentation/server/clinic-settings";

export const instant = false;

type SettingsPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: SettingsPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Settings" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function SettingsPage({ params }: SettingsPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  // The layout already guards this route; the page repeats the check so the
  // data load below can never run without an authenticated dentist.
  await requireDentist(locale);

  const t = await getTranslations({ locale, namespace: "Settings" });
  const result = await loadClinicSettingsPageData();

  if (!result.ok) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <SettingsHeader title={t("title")} description={t("description")} />

        <Alert variant="error" title={t("errors.pageTitle")}>
          {t(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  const { settings, workingHours, logoUrl } = result.value;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <SettingsHeader title={t("title")} description={t("description")} />

      {!settings.timeZone ? (
        <Alert variant="warning" title={t("warnings.timezoneTitle")}>
          {t("warnings.timezone")}
        </Alert>
      ) : null}

      {!settings.currencyCode ? (
        <Alert variant="warning" title={t("warnings.currencyTitle")}>
          {t("warnings.currency")}
        </Alert>
      ) : null}

      <SettingsSection
        description={t("general.description")}
        id="general"
        title={t("general.title")}
      >
        <GeneralSettingsForm locale={locale} settings={settings} />
      </SettingsSection>

      <SettingsSection
        description={t("logo.description")}
        id="logo"
        title={t("logo.title")}
      >
        <LogoSettingsForm
          locale={locale}
          logoUrl={logoUrl}
          settings={settings}
        />
      </SettingsSection>

      <SettingsSection
        description={t("languages.description")}
        id="language"
        title={t("languages.title")}
      >
        <LanguageSettingsForm locale={locale} settings={settings} />
      </SettingsSection>

      <SettingsSection
        description={t("regional.description")}
        id="regional"
        title={t("regional.title")}
      >
        <RegionalSettingsForm locale={locale} settings={settings} />
      </SettingsSection>

      <SettingsSection
        description={t("tax.description")}
        id="tax"
        title={t("tax.title")}
      >
        <TaxSettingsCard locale={locale} settings={settings} />
      </SettingsSection>

      <SettingsSection
        description={t("invoice.description")}
        id="invoice"
        title={t("invoice.title")}
      >
        <InvoiceSettingsForm locale={locale} settings={settings} />
      </SettingsSection>

      <SettingsSection
        description={t("hours.description")}
        id="working-hours"
        title={t("hours.title")}
      >
        <WorkingHoursEditor
          hasTimeZone={Boolean(settings.timeZone)}
          locale={locale}
          periods={workingHours}
        />
      </SettingsSection>
    </div>
  );
}

function SettingsHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        {title}
      </h1>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}
