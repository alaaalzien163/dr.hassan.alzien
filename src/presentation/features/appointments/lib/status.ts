import type { AppointmentStatus } from "@/domain/entities/appointment";
import type { BadgeVariant } from "@/presentation/components/ui/badge";

const STATUS_VARIANTS: Record<AppointmentStatus, BadgeVariant> = {
  scheduled: "brand",
  confirmed: "success",
  completed: "neutral",
  cancelled: "danger",
  no_show: "warning",
};

export function statusBadgeVariant(status: AppointmentStatus): BadgeVariant {
  return STATUS_VARIANTS[status];
}
