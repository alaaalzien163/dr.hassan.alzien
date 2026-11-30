import { NextResponse, type NextRequest } from "next/server";

import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createSupabaseRouteClient } from "@/infrastructure/supabase/route-client";
import { defaultLocale, isLocale } from "@/i18n/config";

/**
 * Handles the redirect target of Supabase email links.
 *
 * Supports both the PKCE flow (`?code=`) and the token-hash flow
 * (`?token_hash=&type=recovery`). If a project still uses the implicit flow,
 * the reset page contains a client fallback that reads the URL fragment.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const localeParam = searchParams.get("locale");
  const locale = isLocale(localeParam) ? localeParam : defaultLocale;

  const nextParam = searchParams.get("next");
  const nextPath =
    nextParam && /^\/(ar|en)\//.test(nextParam)
      ? nextParam
      : `/${locale}/reset-password`;

  const failureUrl = new URL(`/${locale}/reset-password`, origin);
  failureUrl.searchParams.set("error", "invalid_link");

  if (!readSupabaseEnv()) {
    return NextResponse.redirect(failureUrl);
  }

  const successUrl = new URL(nextPath, origin);
  successUrl.searchParams.set("verified", "1");

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const typeParam = searchParams.get("type");
  const otpType =
    typeParam === "recovery" || typeParam === "email" ? typeParam : null;

  if (!code && !(tokenHash && otpType)) {
    return NextResponse.redirect(failureUrl);
  }

  // Cookies are written on the response that the browser actually receives.
  const successResponse = NextResponse.redirect(successUrl);
  const client = createSupabaseRouteClient(request, successResponse);

  try {
    if (code) {
      const { error } = await client.auth.exchangeCodeForSession(code);

      if (error) {
        return NextResponse.redirect(failureUrl);
      }
    } else if (tokenHash && otpType) {
      const { error } = await client.auth.verifyOtp({
        token_hash: tokenHash,
        type: otpType,
      });

      if (error) {
        return NextResponse.redirect(failureUrl);
      }
    }
  } catch {
    return NextResponse.redirect(failureUrl);
  }

  return successResponse;
}
