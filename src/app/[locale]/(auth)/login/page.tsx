import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { isLocale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { LogoutButton } from "@/presentation/features/auth/components/logout-button";
import { AuthPageShell } from "@/presentation/features/auth/components/auth-page-shell";
import { LoginForm } from "@/presentation/features/auth/components/login-form";

type LoginPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ reason?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: LoginPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Auth" });

  return {
    title: t("title"),
    description: t("subtitle"),
  };
}

export default async function LoginPage({
  params,
  searchParams,
}: LoginPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const { reason } = await searchParams;
  const denial =
    reason === "inactive" || reason === "unauthorized" ? reason : null;
  const t = await getTranslations({ locale, namespace: "Auth" });

  return (
    <AuthPageShell
      footer={t("footer")}
      locale={locale}
      subtitle={t("subtitle")}
      title={t("title")}
    >
      {denial ? (
        <Alert
          className="mb-5"
          variant={denial === "inactive" ? "warning" : "error"}
        >
          <p>
            {denial === "inactive"
              ? t("accountInactive")
              : t("notAuthorized")}
          </p>
          <div className="mt-3">
            <LogoutButton locale={locale} />
          </div>
        </Alert>
      ) : null}

      <LoginForm locale={locale} />
    </AuthPageShell>
  );
}
