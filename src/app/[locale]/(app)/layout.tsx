import { notFound } from "next/navigation";
import { Suspense } from "react";

import { isLocale } from "@/i18n/config";
import { AppShell } from "@/presentation/components/layout/app-shell";
import { AppShellSkeleton } from "@/presentation/components/layout/app-shell-skeleton";
import { requireDentist } from "@/presentation/server/auth";

export const instant = false;

type AppLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default function AppLayout({ children, params }: AppLayoutProps) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <AuthenticatedAppLayout params={params}>
        {children}
      </AuthenticatedAppLayout>
    </Suspense>
  );
}

async function AuthenticatedAppLayout({ children, params }: AppLayoutProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const user = await requireDentist(locale);

  return (
    <AppShell locale={locale} user={user}>
      {children}
    </AppShell>
  );
}
