import type { BadgeVariant } from "@/presentation/components/ui/badge";

export function serviceStatusBadgeVariant(
  isActive: boolean,
): BadgeVariant {
  return isActive ? "success" : "neutral";
}
