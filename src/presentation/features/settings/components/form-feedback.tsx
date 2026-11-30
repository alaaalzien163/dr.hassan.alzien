"use client";

import { useTranslations } from "next-intl";

import { Alert } from "@/presentation/components/ui/alert";

import type { SettingsActionState } from "../actions/settings-action-types";

/**
 * Shared success / non-field error feedback. Field-level validation is
 * rendered next to each input instead.
 */
export function FormFeedback({ state }: { state: SettingsActionState }) {
  const t = useTranslations("Settings");

  if (state.status === "saved") {
    return <Alert variant="success">{t("saved")}</Alert>;
  }

  if (state.status === "error" && state.errorCode !== "validation") {
    return <Alert variant="error">{t(`errors.${state.errorCode}`)}</Alert>;
  }

  return null;
}
