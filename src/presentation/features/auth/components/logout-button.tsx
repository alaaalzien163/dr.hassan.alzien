"use client";

import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFormStatus } from "react-dom";

import type { Locale } from "@/i18n/config";
import { buttonClasses } from "@/presentation/components/ui/button";

import { signOutAction } from "../actions/sign-out-action";

function LogoutSubmitButton({ compact }: { compact: boolean }) {
  const t = useTranslations("Common");
  const { pending } = useFormStatus();

  return (
    <button
      aria-label={t("signOut")}
      className={buttonClasses({
        variant: "ghost",
        size: "sm",
        className: compact ? "size-9 px-0" : "w-full justify-start",
      })}
      disabled={pending}
      title={t("signOut")}
      type="submit"
    >
      <LogOut aria-hidden="true" className="size-4" />
      {compact ? null : <span>{t("signOut")}</span>}
    </button>
  );
}

export function LogoutButton({
  locale,
  compact = false,
}: {
  locale: Locale;
  compact?: boolean;
}) {
  return (
    <form action={signOutAction}>
      <input name="locale" type="hidden" value={locale} />
      <LogoutSubmitButton compact={compact} />
    </form>
  );
}
