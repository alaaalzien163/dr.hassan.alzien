"use client";

import {
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  Menu,
  Receipt,
  Settings,
  Stethoscope,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import type { DentistProfile } from "@/domain/entities/dentist-profile";
import { localeDirection, localizePath, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { LogoMark } from "@/presentation/components/brand/logo-mark";
import { Badge } from "@/presentation/components/ui/badge";

import { LanguageSwitcher } from "./language-switcher";
import { ProfileMenu } from "./profile-menu";

type NavigationKey =
  | "dashboard"
  | "appointments"
  | "patients"
  | "services"
  | "invoices"
  | "payments"
  | "reports"
  | "settings";

interface NavigationItem {
  key: NavigationKey;
  path: string;
  icon: LucideIcon;
  /** Module screens exist as placeholders until the schema is approved. */
  soon?: boolean;
}

const mainNavigation: NavigationItem[] = [
  {
    key: "dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
];

const moduleNavigation: NavigationItem[] = [
  {
    key: "appointments",
    path: "/appointments",
    icon: CalendarDays,
    soon: true,
  },
  { key: "patients", path: "/patients", icon: Users, soon: true },
  { key: "services", path: "/services", icon: Stethoscope },
  { key: "invoices", path: "/invoices", icon: Receipt },
  { key: "payments", path: "/payments", icon: Wallet },
  { key: "reports", path: "/reports", icon: BarChart3, soon: true },
  { key: "settings", path: "/settings", icon: Settings },
];

const allNavigation = [...mainNavigation, ...moduleNavigation];

export function AppShell({
  children,
  locale,
  user,
}: {
  children: React.ReactNode;
  locale: Locale;
  user: DentistProfile;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const t = useTranslations("Navigation");
  const brand = useTranslations("Brand");
  const direction = localeDirection[locale];
  const initial = user.displayName.trim().charAt(0);

  const currentItem = allNavigation.find((item) => {
    const href = localizePath(locale, item.path);
    return pathname === href || pathname.startsWith(`${href}/`);
  });

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  function renderItem(item: NavigationItem) {
    const href = localizePath(locale, item.path);
    const active = pathname === href || pathname.startsWith(`${href}/`);
    const Icon = item.icon;

    return (
      <Link
        aria-current={active ? "page" : undefined}
        className={cn(
          "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
          active
            ? "bg-brand-50 text-brand-800"
            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
        )}
        href={href}
        key={item.key}
        onClick={closeMenu}
      >
        <Icon
          aria-hidden="true"
          className={cn(
            "size-5",
            active
              ? "text-brand-700"
              : "text-slate-400 group-hover:text-slate-600",
          )}
        />
        <span className="flex-1">{t(item.key)}</span>
        {item.soon ? (
          <Badge className="px-2 py-0.5 text-[10px]" variant="neutral">
            {t("soon")}
          </Badge>
        ) : active ? (
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-brand-600"
          />
        ) : null}
      </Link>
    );
  }

  return (
    <div className="min-h-dvh">
      {menuOpen ? (
        <button
          aria-label={t("closeMenu")}
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={closeMenu}
          type="button"
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 start-0 z-50 flex w-72 flex-col border-e border-slate-200 bg-white shadow-xl transition-[transform,visibility] duration-200 lg:visible lg:translate-x-0 lg:shadow-none",
          menuOpen
            ? "visible translate-x-0"
            : direction === "rtl"
              ? "invisible translate-x-full"
              : "invisible -translate-x-full",
        )}
        id="app-sidebar"
      >
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-100 px-5">
          <LogoMark />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900">
              {brand("name")}
            </p>
            <p className="truncate text-xs font-medium text-slate-500">
              {brand("tagline")}
            </p>
          </div>
          <button
            aria-label={t("closeMenu")}
            className="flex size-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            onClick={closeMenu}
            type="button"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          <div className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
              {t("main")}
            </p>
            {mainNavigation.map(renderItem)}
          </div>

          <div className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
              {t("modules")}
            </p>
            {moduleNavigation.map(renderItem)}
          </div>
        </nav>

        <div className="shrink-0 border-t border-slate-100 p-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800">
                {initial}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {user.displayName}
                </p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <Badge variant="brand">{brand("role")}</Badge>
              <span className="text-[11px] font-medium text-slate-400">
                {brand("tagline")}
              </span>
            </div>
          </div>
        </div>
      </aside>

      <div className="lg:ps-72">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur lg:px-8">
          <button
            aria-controls="app-sidebar"
            aria-expanded={menuOpen}
            aria-label={t("openMenu")}
            className="flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 lg:hidden"
            onClick={() => setMenuOpen(true)}
            type="button"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>

          <div className="min-w-0 lg:hidden">
            <p className="truncate text-sm font-bold text-slate-900">
              {brand("name")}
            </p>
          </div>

          <div className="hidden min-w-0 lg:block">
            <p className="text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
              {t("workspace")}
            </p>
            <p className="truncate text-sm font-semibold text-slate-800">
              {currentItem ? t(currentItem.key) : brand("tagline")}
            </p>
          </div>

          <div className="ms-auto flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher className="hidden sm:inline-flex" locale={locale} />
            <ProfileMenu locale={locale} user={user} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
