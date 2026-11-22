import { type NextFetchEvent, type NextRequest, NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { verifyAdminJwt } from "@/lib/auth/jwt";

// ─── Admin Auth Configuration ────────────────────────────────────────────────
const ADMIN_COOKIE_NAME = "admin_token";
const ADMIN_LOGIN_PATH = "/admin/login";
const ADMIN_LOGIN_API = "/api/admin/login";

/**
 * Custom Admin JWT Auth Handler.
 * Runs strictly on /admin/* and /api/admin/* routes.
 * Completely separate from Clerk.
 */
async function handleAdminAuth(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Allow public admin endpoints without token verification
  if (pathname === ADMIN_LOGIN_PATH || pathname === ADMIN_LOGIN_API) {
    return NextResponse.next();
  }

  const isApi = pathname.startsWith("/api/admin");

  const reject = (clearCookie = false) => {
    if (isApi) {
      const res = NextResponse.json(
        { success: false, message: "Unauthorized. Admin authentication required." },
        { status: 401 }
      );
      if (clearCookie) res.cookies.delete(ADMIN_COOKIE_NAME);
      return res;
    }

    const loginUrl = new URL(ADMIN_LOGIN_PATH, request.url);
    loginUrl.searchParams.set("from", pathname);
    const res = NextResponse.redirect(loginUrl);
    if (clearCookie) res.cookies.delete(ADMIN_COOKIE_NAME);
    return res;
  };

  // 2. Extract admin_token from cookies or Authorization Bearer header
  let token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }
  }

  if (!token) {
    return reject(false);
  }

  // 3. Verify JWT with jose
  try {
    await verifyAdminJwt(token);
    return NextResponse.next();
  } catch (error) {
    console.error("[Middleware] Invalid or expired admin token:", error);
    return reject(true);
  }
}

// ─── Student (Clerk) Auth Configuration ───────────────────────────────────────

// Routes that must ALWAYS be public (never intercepted by Clerk).
// This ensures Googlebot and logged-out visitors see the landing page,
// and that Next.js-generated robots.txt / sitemap.xml are served correctly.
const isPublicRoute = createRouteMatcher([
  "/",
  "/robots.txt",
  "/sitemap.xml",
  "/sign-in(.*)",
  "/sign-up(.*)",
]);

const isStudentProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/profile(.*)",
]);

const isOnboardingRoute = createRouteMatcher(["/onboarding(.*)"]);

const clerkHandler = clerkMiddleware(async (auth, request) => {
  // Always allow truly public routes through without any Clerk check.
  // This keeps the landing page, robots.txt, and sitemap.xml open to
  // Googlebot and unauthenticated visitors.
  if (isPublicRoute(request)) {
    return NextResponse.next();
  }

  const { sessionClaims } = await auth();

  // Extract isOnboarded flag if custom Clerk session claims or metadata are configured
  const metadata =
    (sessionClaims?.metadata as Record<string, unknown> | undefined) ||
    (sessionClaims?.publicMetadata as Record<string, unknown> | undefined);
  const isOnboarded = metadata?.isOnboarded;

  // 1. Protect student routes (e.g. /dashboard, /profile)
  if (isStudentProtectedRoute(request)) {
    await auth.protect();

    // If metadata explicitly indicates not onboarded, redirect to /onboarding
    if (isOnboarded === false) {
      const onboardingUrl = new URL("/onboarding", request.url);
      return NextResponse.redirect(onboardingUrl);
    }
  }

  // 2. Protect /onboarding route (requires authentication; if already onboarded, send to /dashboard)
  if (isOnboardingRoute(request)) {
    await auth.protect();

    if (isOnboarded === true) {
      const dashboardUrl = new URL("/dashboard", request.url);
      return NextResponse.redirect(dashboardUrl);
    }
  }
});

// ─── Unified Middleware ───────────────────────────────────────────────────────
export async function middleware(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;

  // CRITICAL: Completely bypass Clerk for all admin routes to prevent conflicts
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    return handleAdminAuth(request);
  }

  // Delegate all student & public routes to Clerk
  return clerkHandler(request, event);
}

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
