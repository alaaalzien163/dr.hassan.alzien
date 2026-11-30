export interface SupabaseEnv {
  url: string;
  /** Publishable key (new format) or legacy anon key. Both are safe for the browser. */
  key: string;
}

let cachedEnv: SupabaseEnv | null | undefined;

function readKey(): string | undefined {
  // Supabase renamed the browser-safe key. Support both names so an existing
  // `.env.local` keeps working after migrating to the publishable key format.
  const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  return publishable || anon;
}

/**
 * Reads the public Supabase configuration without ever logging its values.
 * Returns null when the project has not been configured yet so that the
 * presentation layer can show a clear, non-technical error.
 */
export function readSupabaseEnv(): SupabaseEnv | null {
  if (cachedEnv !== undefined) {
    return cachedEnv;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = readKey();

  cachedEnv = url && key ? { url, key } : null;

  return cachedEnv;
}

export function requireSupabaseEnv(): SupabaseEnv {
  const env = readSupabaseEnv();

  if (!env) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local.",
    );
  }

  return env;
}
