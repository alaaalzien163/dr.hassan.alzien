import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "@/types/database";

import { requireSupabaseEnv } from "../config/env";

/**
 * Request-scoped Supabase client for Server Components and Server Actions.
 *
 * Server Components cannot write cookies. The session is refreshed by the
 * proxy on every request, so the failure to write here is expected.
 */
export async function createSupabaseServerClient() {
  const { url, key } = requireSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component render. The proxy owns cookie writes.
        }
      },
    },
  });
}
