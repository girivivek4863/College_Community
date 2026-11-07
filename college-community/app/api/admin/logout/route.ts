import { NextResponse } from "next/server";

const COOKIE_NAME = "admin_token";

/**
 * POST /api/admin/logout
 *
 * Expires the admin_token cookie immediately (maxAge = 0).
 * The client is responsible for navigating to /admin/login after this call.
 */
export async function POST() {
  const response = NextResponse.json(
    { success: true, message: "Logged out successfully" },
    { status: 200 }
  );

  // Overwrite the cookie with an empty value and maxAge=0 → browser deletes it
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });

  return response;
}

