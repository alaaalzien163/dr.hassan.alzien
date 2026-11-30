"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { getSupabaseBrowserClient } from "@/infrastructure/supabase/browser-client";
import { Alert } from "@/presentation/components/ui/alert";

type BridgeStatus = "waiting" | "verifying" | "error";

/**
 * Fallback for Supabase projects that still send the implicit-flow recovery
 * link (`#access_token=...`). PKCE and token-hash links are handled on the
 * server by `/auth/callback` and never reach this component.
 */
export function RecoverySessionBridge() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const pathname = usePathname();
  const [status, setStatus] = useState<BridgeStatus>("waiting");

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");

    if (!hash.includes("access_token")) {
      return;
    }

    const params = new URLSearchParams(hash);
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    const type = params.get("type");

    if (!accessToken || !refreshToken || (type && type !== "recovery")) {
      return;
    }

    try {
      getSupabaseBrowserClient()
        .auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        .then(({ error }) => {
          if (error) {
            setStatus("error");
            return;
          }

          router.replace(`${pathname}?verified=1`);
        })
        .catch(() => {
          setStatus("error");
        });
    } catch {
      // Missing browser configuration: report it asynchronously so the effect
      // never calls setState during the render commit.
      queueMicrotask(() => setStatus("error"));
    }
  }, [pathname, router]);

  if (status === "error") {
    return <Alert variant="error">{t("resetLinkInvalid")}</Alert>;
  }

  if (status === "verifying") {
    return (
      <Alert variant="info">
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-brand-600 border-t-transparent"
          />
          {t("verifyingLink")}
        </span>
      </Alert>
    );
  }

  return <Alert variant="info">{t("recoveryInstructions")}</Alert>;
}
