"use client";

import { Power, PowerOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState, useActionState } from "react";

import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";

import { initialServiceActionState } from "../actions/service-action-types";
import { setServiceActiveAction } from "../actions/set-service-active-action";

export function ServiceStatusControl({
  locale,
  serviceId,
  serviceName,
  isActive,
  size = "sm",
}: {
  locale: Locale;
  serviceId: string;
  serviceName: string;
  isActive: boolean;
  size?: "sm" | "md";
}) {
  const t = useTranslations("Services");
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    setServiceActiveAction,
    initialServiceActionState,
  );
  const [isOpen, setIsOpen] = useState(false);
  const isDone = state.status === "activated" || state.status === "deactivated";

  useEffect(() => {
    if (!isDone) {
      return;
    }

    // `showDialog` already hides the dialog once the action succeeds.
    router.refresh();
  }, [isDone, router]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!isActive) {
    return (
      <div className="space-y-2">
        <form action={formAction}>
          <input name="locale" type="hidden" value={locale} />
          <input name="serviceId" type="hidden" value={serviceId} />
          <input name="isActive" type="hidden" value="true" />
          <Button isLoading={isPending} size={size} type="submit" variant="secondary">
            <Power aria-hidden="true" className="size-4" />
            {isPending ? t("status.activating") : t("table.activate")}
          </Button>
        </form>
        {state.status === "error" ? (
          <Alert variant="error">{t(`errors.${state.errorCode}`)}</Alert>
        ) : null}
      </div>
    );
  }

  const showDialog = isOpen && !isDone;

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        size={size}
        type="button"
        variant="ghost"
      >
        <PowerOff aria-hidden="true" className="size-4" />
        {t("table.deactivate")}
      </Button>

      {showDialog ? (
        <div
          aria-labelledby="service-deactivate-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2
              className="text-lg font-bold text-slate-900"
              id="service-deactivate-title"
            >
              {t("deactivate.title")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {t("deactivate.description")}
            </p>
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
              {serviceName}
            </p>

            {state.status === "error" ? (
              <div className="mt-4">
                <Alert variant="error">{t(`errors.${state.errorCode}`)}</Alert>
              </div>
            ) : null}

            <form action={formAction} className="mt-5 flex justify-end gap-2">
              <input name="locale" type="hidden" value={locale} />
              <input name="serviceId" type="hidden" value={serviceId} />
              <input name="isActive" type="hidden" value="false" />
              <Button
                onClick={() => setIsOpen(false)}
                type="button"
                variant="ghost"
              >
                {t("deactivate.cancel")}
              </Button>
              <Button isLoading={isPending} type="submit" variant="danger">
                {isPending ? t("status.deactivating") : t("deactivate.confirm")}
              </Button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
