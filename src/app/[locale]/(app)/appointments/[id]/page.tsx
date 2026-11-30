import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { appointmentIdSchema } from "@/application/validation/appointment";
import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { AppointmentDetails } from "@/presentation/features/appointments/components/appointment-details";
import { requireDentist } from "@/presentation/server/auth";
import { loadAppointmentDetailsPageData } from "@/presentation/server/appointments";

export const instant = false;

type AppointmentDetailsPageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export async function generateMetadata({
  params,
}: AppointmentDetailsPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Appointments" });

  return {
    title: t("details.pageTitle"),
    description: t("description"),
  };
}

export default async function AppointmentDetailsPage({
  params,
}: AppointmentDetailsPageProps) {
  const { locale, id } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  await requireDentist(locale);

  if (!appointmentIdSchema.safeParse(id).success) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Appointments" });
  const result = await loadAppointmentDetailsPageData(id);

  if (!result.ok) {
    if (result.error === "not_found") {
      notFound();
    }

    return (
      <div className="space-y-4">
        <Alert title={t("errors.loadFailed")} variant="error">
          {t(`errors.${result.error}`)}
        </Alert>
      </div>
    );
  }

  return (
    <AppointmentDetails
      appointment={result.value.appointment}
      locale={locale}
      timeZone={result.value.timeZone}
    />
  );
}
