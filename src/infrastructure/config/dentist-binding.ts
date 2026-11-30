import "server-only";

import type { DentistBinding } from "@/domain/policies/dentist-access";

/**
 * Optional hard binding of the clinic system to a single dentist account.
 *
 * These are server-only variables (no `NEXT_PUBLIC_` prefix) and are never
 * sent to the browser. When both are empty the system accepts the one
 * authenticated account, which is how the project is currently configured.
 */
export function readDentistBinding(): DentistBinding {
  const userId = process.env.AUTHORIZED_DENTIST_ID?.trim();
  const email = process.env.AUTHORIZED_DENTIST_EMAIL?.trim();

  return {
    ...(userId ? { userId } : {}),
    ...(email ? { email } : {}),
  };
}
