import type { User } from "@supabase/supabase-js";

import type { AuthenticatedUser } from "@/domain/entities/authenticated-user";

export function toAuthenticatedUser(user: User): AuthenticatedUser {
  const metadata = user.user_metadata as Record<string, unknown> | undefined;
  const metadataName =
    typeof metadata?.full_name === "string"
      ? metadata.full_name
      : typeof metadata?.name === "string"
        ? metadata.name
        : undefined;

  const email = user.email ?? "";
  const fallbackName = email.split("@")[0] || "—";

  return {
    id: user.id,
    email,
    displayName: metadataName?.trim() || fallbackName,
  };
}
