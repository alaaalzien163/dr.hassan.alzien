import "server-only";

import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";

import type { Database } from "@/types/database";

import { requireSupabaseEnv } from "../config/env";

/**
 * Supabase client for Route Handlers. Cookies are written directly on the
 * response that is returned to the browser, which is the only reliable place
 * to persist a session established by an email link.
 */
export function createSupabaseRouteClient(
  request: NextRequest,
  response: NextResponse,
) {
  const { url, key } = requireSupabaseEnv();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });
}
