/**
 * Next.js Edge Middleware — Admin Route Protection
 *
 * Runs on every request matching the matcher configuration.
 *
 * Rules:
 *  1. /admin/login and /api/admin/login are strictly public (excluded from redirect loop).
 *  2. For /api/admin/*, unauthenticated/invalid requests return JSON 401 instead of redirecting.
 *  3. For /admin/* pages, unauthenticated/invalid requests redirect to /admin/login.
 *  4. If the token is valid, allow the request to proceed.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyAdminJwt } from "@/lib/auth/jwt";

const COOKIE_NAME = "admin_token";
const LOGIN_PATH = "/admin/login";
const LOGIN_API_PATH = "/api/admin/login";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Allow public admin endpoints without authentication (prevents redirect loops)
  if (pathname === LOGIN_PATH || pathname === LOGIN_API_PATH) {
    return NextResponse.next();
  }

  const isApi = pathname.startsWith("/api/admin");

  // Helper for unauthenticated response: 401 JSON for APIs, redirect for pages
  const reject = (clearCookie = false) => {
    if (isApi) {
      const res = NextResponse.json(
        { success: false, message: "Unauthorized. Admin authentication required." },
        { status: 401 }
      );
      if (clearCookie) res.cookies.delete(COOKIE_NAME);
      return res;
    }

    const loginUrl = new URL(LOGIN_PATH, request.url);
    loginUrl.searchParams.set("from", pathname);
    const res = NextResponse.redirect(loginUrl);
    if (clearCookie) res.cookies.delete(COOKIE_NAME);
    return res;
  };

  // 2. Extract admin_token from cookies or Authorization Bearer header
  let token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }
  }

  if (!token) {
    return reject(false);
  }

  // 3. Cryptographically verify the token using jose
  try {
    await verifyAdminJwt(token);
    return NextResponse.next();
  } catch (error) {
    console.error("[Middleware] Invalid or expired admin token:", error);
    return reject(true);
  }
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
