import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { isLocale } from "@/i18n/config";
import { AuthPageShell } from "@/presentation/features/auth/components/auth-page-shell";
import { ForgotPasswordForm } from "@/presentation/features/auth/components/forgot-password-form";

type ForgotPasswordPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: ForgotPasswordPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Auth" });

  return {
    title: t("forgotPasswordTitle"),
    description: t("forgotPasswordSubtitle"),
  };
}

export default async function ForgotPasswordPage({
  params,
}: ForgotPasswordPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Auth" });

  return (
    <AuthPageShell
      footer={
        <Link
          className="font-semibold text-brand-700 hover:text-brand-800 hover:underline"
          href={`/${locale}/login`}
        >
          {t("backToLogin")}
        </Link>
      }
      locale={locale}
      subtitle={t("forgotPasswordSubtitle")}
      title={t("forgotPasswordTitle")}
    >
      <ForgotPasswordForm locale={locale} />
    </AuthPageShell>
  );
}
