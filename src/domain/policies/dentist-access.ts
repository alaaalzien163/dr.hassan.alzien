export interface DentistIdentity {
  userId: string;
  email: string;
  /**
   * Trusted claims only. `app_metadata` can be written with the service role
   * and cannot be edited by the signed-in user, unlike `user_metadata`.
   */
  appMetadata: Record<string, unknown>;
}

/**
 * Optional binding of the system to exactly one account. Configured through
 * server-only environment variables until the dentist profile table is
 * approved and available.
 */
export interface DentistBinding {
  userId?: string;
  email?: string;
}

export type DentistAccessDenial = "inactive" | "unauthorized";

export interface DentistAccessDecision {
  allowed: boolean;
  denial?: DentistAccessDenial;
}

const INACTIVE_STATUSES = new Set(["inactive", "suspended", "disabled"]);
const ACTIVE_FLAG_KEYS = ["is_active", "dentist_active", "active"] as const;

/**
 * Pure access policy with no framework or database dependency.
 *
 * It is shared by the proxy (optimistic redirects) and the data access layer
 * (final enforcement) so both always agree on who may enter the clinic.
 */
export function resolveDentistAccess(
  identity: DentistIdentity,
  binding: DentistBinding = {},
): DentistAccessDecision {
  if (binding.userId && identity.userId !== binding.userId) {
    return { allowed: false, denial: "unauthorized" };
  }

  if (
    binding.email &&
    identity.email.trim().toLowerCase() !== binding.email.trim().toLowerCase()
  ) {
    return { allowed: false, denial: "unauthorized" };
  }

  const metadata = identity.appMetadata;
  const status = readStatus(metadata);

  if (status && INACTIVE_STATUSES.has(status)) {
    return { allowed: false, denial: "inactive" };
  }

  for (const key of ACTIVE_FLAG_KEYS) {
    if (metadata[key] === false) {
      return { allowed: false, denial: "inactive" };
    }
  }

  return { allowed: true };
}

function readStatus(metadata: Record<string, unknown>): string | null {
  const raw = metadata.dentist_status ?? metadata.status;

  return typeof raw === "string" ? raw.trim().toLowerCase() : null;
}
