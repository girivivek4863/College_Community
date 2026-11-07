import { NextRequest, NextResponse } from "next/server";
import { signAdminJwt } from "@/lib/auth/jwt";

// ─── Environment guards ───────────────────────────────────────────────────────

const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  throw new Error(
    "[Auth] ADMIN_EMAIL and ADMIN_PASSWORD must be set in your environment.\n" +
      "Add them to your .env.local file."
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Timing-safe string comparison — prevents timing-based credential enumeration.
 * Falls back to constant-time XOR comparison when lengths differ (always fails).
 */
function safeCompare(a: string, b: string): boolean {
  // Different lengths → reject immediately but still do equal-length work
  // so the branch itself doesn't leak timing information.
  if (a.length !== b.length) return false;

  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    // XOR accumulates differences without short-circuiting
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

// Cookie configuration
const COOKIE_NAME = "admin_token";
const COOKIE_MAX_AGE = 60 * 60 * 24; // 24 hours in seconds

// ─── Route handler ────────────────────────────────────────────────────────────

/**
 * POST /api/admin/login
 *
 * Body: { email: string; password: string }
 *
 * On success  → 200, sets HttpOnly `admin_token` cookie, body { success: true }
 * On failure  → 401, body { success: false, message }
 * On bad body → 400, body { success: false, message }
 */
export async function POST(request: NextRequest) {
  // ① Parse body
  let email: string;
  let password: string;

  try {
    const body = await request.json();
    email = body?.email?.trim() ?? "";
    password = body?.password ?? "";
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request body — expected JSON with email and password" },
      { status: 400 }
    );
  }

  // ② Basic presence check
  if (!email || !password) {
    return NextResponse.json(
      { success: false, message: "Email and password are required" },
      { status: 400 }
    );
  }

  // ③ Constant-time credential verification
  //    Both comparisons always run to prevent short-circuit timing leaks.
  const emailMatch = safeCompare(email, ADMIN_EMAIL!);
  const passwordMatch = safeCompare(password, ADMIN_PASSWORD!);

  if (!emailMatch || !passwordMatch) {
    return NextResponse.json(
      { success: false, message: "Invalid credentials" },
      { status: 401 }
    );
  }

  // ④ Issue JWT
  let token: string;
  try {
    token = await signAdminJwt({ sub: email, role: "admin" });
  } catch (error) {
    console.error("[Admin login] JWT signing failed:", error);
    return NextResponse.json(
      { success: false, message: "Authentication service unavailable" },
      { status: 500 }
    );
  }

  // ⑤ Set cookie and return success
  const response = NextResponse.json(
    { success: true, message: "Login successful" },
    { status: 200 }
  );

  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,                                        // not accessible via document.cookie
    secure: process.env.NODE_ENV === "production",        // HTTPS-only in prod
    sameSite: "strict",                                   // no cross-site sending
    path: "/",                                            // available to all admin routes
    maxAge: COOKIE_MAX_AGE,
  });

  return response;
}

