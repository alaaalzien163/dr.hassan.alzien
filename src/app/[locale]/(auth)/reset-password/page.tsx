import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { AuthPageShell } from "@/presentation/features/auth/components/auth-page-shell";
import { RecoverySessionBridge } from "@/presentation/features/auth/components/recovery-session-bridge";
import { ResetPasswordForm } from "@/presentation/features/auth/components/reset-password-form";

type ResetPasswordPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; verified?: string }>;
};

export async function generateMetadata({
  params,
}: ResetPasswordPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Auth" });

  return {
    title: t("resetPasswordTitle"),
    description: t("resetPasswordSubtitle"),
  };
}

export default async function ResetPasswordPage({
  params,
  searchParams,
}: ResetPasswordPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const { error, verified } = await searchParams;
  const t = await getTranslations({ locale, namespace: "Auth" });
  const isVerified = verified === "1";
  const hasError = error === "invalid_link";

  return (
    <AuthPageShell
      footer={
        <Link
          className="font-semibold text-brand-700 hover:text-brand-800 hover:underline"
          href={`/${locale}/${hasError ? "forgot-password" : "login"}`}
        >
          {hasError ? t("requestNewLink") : t("backToLogin")}
        </Link>
      }
      locale={locale}
      subtitle={t("resetPasswordSubtitle")}
      title={t("resetPasswordTitle")}
    >
      {hasError ? (
        <Alert variant="error">{t("resetLinkInvalid")}</Alert>
      ) : isVerified ? (
        <ResetPasswordForm locale={locale} />
      ) : (
        <RecoverySessionBridge />
      )}
    </AuthPageShell>
  );
}
