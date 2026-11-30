import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";

import type { Database } from "@/types/database";

import { readSupabaseEnv } from "../config/env";

export interface PendingCookie {
  name: string;
  value: string;
  options: CookieOptions;
}

export interface SessionRefreshResult {
  configured: boolean;
  user: User | null;
  cookiesToSet: PendingCookie[];
  headers: Record<string, string>;
}

/**
 * Refreshes the Supabase session from the proxy.
 *
 * Refreshed cookies are written back to the incoming request as well as
 * collected for the outgoing response, so the current render sees the new
 * session instead of the expired one.
 */
export async function refreshSupabaseSession(
  request: NextRequest,
): Promise<SessionRefreshResult> {
  const env = readSupabaseEnv();

  if (!env) {
    return { configured: false, user: null, cookiesToSet: [], headers: {} };
  }

  const cookiesToSet: PendingCookie[] = [];
  const headers: Record<string, string> = {};

  const supabase = createServerClient<Database>(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookies, responseHeaders) {
        cookies.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        cookiesToSet.push(...cookies);
        Object.assign(headers, responseHeaders);
      },
    },
  });

  const { data } = await supabase.auth.getUser();

  return {
    configured: true,
    user: data.user,
    cookiesToSet,
    headers,
  };
}
