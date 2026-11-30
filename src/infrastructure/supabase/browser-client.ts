"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import { requireSupabaseEnv } from "../config/env";

let browserClient: SupabaseClient<Database> | undefined;

/**
 * Browser Supabase client. Kept lazy so that it is only created when a
 * client-side feature actually needs it (for example the recovery link
 * fallback, or future realtime/storage access).
 */
export function getSupabaseBrowserClient(): SupabaseClient<Database> {
  if (!browserClient) {
    const { url, key } = requireSupabaseEnv();
    browserClient = createBrowserClient<Database>(url, key);
  }

  return browserClient;
}
