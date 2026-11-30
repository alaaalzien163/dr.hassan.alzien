import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";

import "../globals.css";

import {
  isLocale,
  localeDirection,
  locales,
  type Locale,
} from "@/i18n/config";

type LocaleLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    title: {
      default: t("title"),
      template: `%s · ${t("title")}`,
    },
    description: t("description"),
    robots: {
      index: false,
      follow: false,
    },
  };
}

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#10433f",
};

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const typedLocale: Locale = locale;
  const messages = await getMessages();

  return (
    <html dir={localeDirection[typedLocale]} lang={typedLocale}>
      <head>
        <link
          as="font"
          crossOrigin="anonymous"
          href={
            typedLocale === "ar"
              ? "/fonts/cairo-arabic.woff2"
              : "/fonts/inter-latin.woff2"
          }
          rel="preload"
          type="font/woff2"
        />
      </head>
      <body>
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
