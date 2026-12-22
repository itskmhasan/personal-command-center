import createIntlMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/lib/constants";
import { updateSession } from "@/lib/supabase/middleware";
import { routing } from "./i18n/routing";

const handleI18nRouting = createIntlMiddleware(routing);

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/finance",
  "/documents",
  "/tasks",
  "/notes",
  "/calendar",
  "/family",
  "/tools",
  "/settings",
];

function extractLocaleAndPath(pathname: string): { locale: string; restPath: string } {
  for (const locale of SUPPORTED_LOCALES) {
    if (pathname === `/${locale}`) {
      return { locale, restPath: "/" };
    }
    if (pathname.startsWith(`/${locale}/`)) {
      return { locale, restPath: pathname.slice(locale.length + 1) };
    }
  }
  return { locale: DEFAULT_LOCALE, restPath: pathname };
}

function isProtectedPath(restPath: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => restPath === prefix || restPath.startsWith(`${prefix}/`),
  );
}

export async function proxy(request: NextRequest) {
  const intlResponse = handleI18nRouting(request);
  const { pathname } = request.nextUrl;

  // If next-intl issued a redirect (e.g., / -> /en), let it complete immediately.
  if (intlResponse.headers.get("location")) {
    return intlResponse;
  }

  const { locale, restPath } = extractLocaleAndPath(pathname);
  const session = await updateSession(request, intlResponse);

  const isAuthPage = restPath === "/login";
  const isProtected = isProtectedPath(restPath);

  if (restPath === "/") {
    const target =
      session.isConfigured && session.isAuthenticated && session.isAuthorizedOwner
        ? `/${locale}/dashboard`
        : session.isConfigured
          ? `/${locale}/login`
          : `/${locale}/login?error=unconfigured`;
    return NextResponse.redirect(new URL(target, request.url));
  }

  if (isProtected) {
    if (!session.isConfigured) {
      return NextResponse.redirect(new URL(`/${locale}/login?error=unconfigured`, request.url));
    }
    if (!session.isAuthenticated) {
      const loginUrl = new URL(`/${locale}/login`, request.url);
      loginUrl.searchParams.set("next", restPath);
      return NextResponse.redirect(loginUrl);
    }
    if (!session.isAuthorizedOwner) {
      return NextResponse.redirect(new URL(`/${locale}/login?error=unauthorized`, request.url));
    }
  }

  if (isAuthPage && session.isConfigured && session.isAuthenticated && session.isAuthorizedOwner) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
  }

  return session.response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
