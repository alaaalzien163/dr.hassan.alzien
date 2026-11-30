"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

import { cn } from "@/lib/cn";
import { Button } from "@/presentation/components/ui/button";

/**
 * Re-renders the server component on demand. No data is cached across
 * requests, so `router.refresh()` is enough to fetch fresh numbers.
 */
export function DashboardRefreshButton() {
  const router = useRouter();
  const t = useTranslations("Dashboard");
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      aria-label={isPending ? t("refreshing") : t("refresh")}
      disabled={isPending}
      onClick={() => {
        startTransition(() => {
          router.refresh();
        });
      }}
      size="sm"
      type="button"
      variant="secondary"
    >
      <RefreshCw
        aria-hidden="true"
        className={cn("size-4", isPending && "animate-spin")}
      />
      <span className="hidden sm:inline">
        {isPending ? t("refreshing") : t("refresh")}
      </span>
    </Button>
  );
}
