import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { isAppLocale, routing, type AppLocale } from "./i18n/routing";

const handleI18n = createMiddleware(routing);

/** next-intl default cookie name when using createMiddleware. */
const LOCALE_COOKIE = "NEXT_LOCALE";

function negotiateLocale(request: NextRequest): AppLocale {
  const fromCookie = request.cookies.get(LOCALE_COOKIE)?.value;
  if (fromCookie && isAppLocale(fromCookie)) {
    return fromCookie;
  }

  const header = request.headers.get("accept-language") ?? "";
  const tokens = header
    .split(",")
    .map((part: string) => part.trim().split(";")[0]?.toLowerCase())
    .filter((v: string | undefined): v is string => Boolean(v));

  for (const token of tokens) {
    if (token === "pl" || token.startsWith("pl-")) return "pl";
    if (token === "en" || token.startsWith("en-")) return "en";
  }
  return "en";
}

function pathLocale(pathname: string): AppLocale | undefined {
  const match = pathname.match(/^\/(pl|en)(?=\/|$)/);
  const value = match?.[1];
  return value && isAppLocale(value) ? value : undefined;
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const fromPath = pathLocale(pathname);

  // Prefiks URL wygrywa — zapamiętaj w cookie.
  if (fromPath) {
    const response = handleI18n(request);
    response.cookies.set(LOCALE_COOKIE, fromPath, { path: "/" });
    return response;
  }

  const locale = negotiateLocale(request);

  // Bez prefixu + locale ≠ default → redirect na /{locale}/...
  if (locale !== routing.defaultLocale) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? `/${locale}` : `/${locale}${pathname}`;
    const response = NextResponse.redirect(url);
    response.cookies.set(LOCALE_COOKIE, locale, { path: "/" });
    return response;
  }

  const response = handleI18n(request);
  if (!request.cookies.get(LOCALE_COOKIE)?.value) {
    response.cookies.set(LOCALE_COOKIE, locale, { path: "/" });
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
