import { NextResponse, type NextRequest } from "next/server";

import {
  resolveDentistAccess,
  type DentistAccessDecision,
} from "@/domain/policies/dentist-access";
import { readDentistBinding } from "@/infrastructure/config/dentist-binding";
import { refreshSupabaseSession } from "@/infrastructure/supabase/proxy-client";
import {
  defaultLocale,
  getLocaleFromPathname,
  isLocale,
  LOCALE_COOKIE_NAME,
} from "@/i18n/config";

const PUBLIC_PATHS = new Set([
  "/login",
  "/forgot-password",
  "/reset-password",
]);

/**
 * Request pipeline:
 * 1. Let Supabase auth callbacks through untouched.
 * 2. Resolve and validate the locale prefix.
 * 3. Refresh the Supabase session and propagate rotated cookies.
 * 4. Apply optimistic authentication redirects.
 *
 * Authorization is enforced again in the protected layout, close to the data.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Email confirmation / recovery links land on `/auth/callback`, which has no
  // locale segment and manages its own cookies.
  if (pathname.startsWith("/auth/")) {
    return NextResponse.next();
  }

  if (pathname === "/") {
    const cookieLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
    const locale = isLocale(cookieLocale) ? cookieLocale : defaultLocale;
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}`;
    return NextResponse.redirect(url);
  }

  const pathLocale = getLocaleFromPathname(pathname);

  if (!pathLocale) {
    const segments = pathname.split("/").filter(Boolean);
    const firstSegment = segments[0];
    const looksLikeLocale =
      firstSegment !== undefined &&
      /^[a-z]{2}(-[A-Za-z]{2})?$/.test(firstSegment);
    const targetSegments = looksLikeLocale ? segments.slice(1) : segments;
    const url = request.nextUrl.clone();
    url.pathname =
      targetSegments.length > 0
        ? `/${defaultLocale}/${targetSegments.join("/")}`
        : `/${defaultLocale}`;
    return NextResponse.redirect(url);
  }

  const locale = pathLocale;
  const { user, cookiesToSet, headers, configured } =
    await refreshSupabaseSession(request);

  const response = NextResponse.next({ request });

  cookiesToSet.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  Object.entries(headers).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  if (!configured) {
    return response;
  }

  const pathWithoutLocale = pathname.slice(locale.length + 1) || "/";
  const isPublicPath =
    PUBLIC_PATHS.has(pathWithoutLocale) ||
    Array.from(PUBLIC_PATHS).some((path) =>
      pathWithoutLocale.startsWith(`${path}/`),
    );

  if (!user && !isPublicPath) {
    return redirectWithCookies(loginUrl(request, locale), response);
  }

  if (!user) {
    return response;
  }

  const access = resolveDentistAccess(
    {
      userId: user.id,
      email: user.email ?? "",
      appMetadata: (user.app_metadata ?? {}) as Record<string, unknown>,
    },
    readDentistBinding(),
  );

  if (!access.allowed) {
    return redirectDeniedUser(request, response, locale, access, pathWithoutLocale);
  }

  if (pathWithoutLocale === "/login") {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = `/${locale}/dashboard`;
    dashboardUrl.search = "";
    return redirectWithCookies(dashboardUrl, response);
  }

  return response;
}

function redirectDeniedUser(
  request: NextRequest,
  response: NextResponse,
  locale: string,
  access: DentistAccessDecision,
  pathWithoutLocale: string,
): NextResponse {
  const reason = access.denial ?? "unauthorized";

  if (pathWithoutLocale === "/login") {
    // The login page shows a clear explanation instead of bouncing forever.
    if (request.nextUrl.searchParams.get("reason") === reason) {
      return response;
    }

    const url = loginUrl(request, locale);
    url.searchParams.set("reason", reason);
    return redirectWithCookies(url, response);
  }

  if (pathWithoutLocale.startsWith("/forgot-password") ||
      pathWithoutLocale.startsWith("/reset-password")) {
    return response;
  }

  const url = loginUrl(request, locale);
  url.searchParams.set("reason", reason);
  return redirectWithCookies(url, response);
}

function loginUrl(request: NextRequest, locale: string): URL {
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}/login`;
  url.search = "";
  return url;
}

function redirectWithCookies(url: URL, source: NextResponse): NextResponse {
  const redirect = NextResponse.redirect(url);

  source.cookies.getAll().forEach((cookie) => {
    redirect.cookies.set(cookie);
  });

  const cacheHeaders = ["cache-control", "expires", "pragma"];

  cacheHeaders.forEach((key) => {
    const value = source.headers.get(key);

    if (value) {
      redirect.headers.set(key, value);
    }
  });

  return redirect;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
