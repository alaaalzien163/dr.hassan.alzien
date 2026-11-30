"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import type { DentistProfile } from "@/domain/entities/dentist-profile";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { Badge } from "@/presentation/components/ui/badge";

import { LogoutButton } from "../../features/auth/components/logout-button";
import { LanguageSwitcher } from "./language-switcher";

export function ProfileMenu({
  locale,
  user,
}: {
  locale: Locale;
  user: DentistProfile;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const t = useTranslations("Common");
  const brand = useTranslations("Brand");
  const initial = user.displayName.trim().charAt(0);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t("accountMenu")}
        className={cn(
          "flex items-center gap-2 rounded-full p-1 pe-2 transition-colors hover:bg-slate-100",
          open && "bg-slate-100",
        )}
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span className="flex size-9 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800">
          {initial}
        </span>
        <span className="hidden text-start md:block">
          <span className="block max-w-36 truncate text-sm font-semibold text-slate-900">
            {user.displayName}
          </span>
          <span className="block max-w-36 truncate text-[11px] font-medium text-slate-500">
            {brand("role")}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 text-slate-400 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div
          aria-label={t("accountMenu")}
          className="absolute end-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          role="group"
        >
          <div className="border-b border-slate-100 bg-slate-50/70 p-4">
            <p className="text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
              {t("signedInAs")}
            </p>
            <p className="mt-1 truncate text-sm font-bold text-slate-900">
              {user.displayName}
            </p>
            <p
              className="truncate text-xs text-slate-500"
              dir="ltr"
              title={user.email}
            >
              {user.email}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Badge variant="brand">{brand("role")}</Badge>
              <Badge variant="success">{t("active")}</Badge>
            </div>
          </div>

          <div className="space-y-1 p-2">
            <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5">
              <span className="text-xs font-medium text-slate-500">
                {t("language")}
              </span>
              <LanguageSwitcher locale={locale} />
            </div>
            <div className="border-t border-slate-100 p-1 pt-2">
              <LogoutButton locale={locale} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
