/**
 * JWT utilities — built on `jose`, which runs in both Node.js and
 * Next.js Edge runtimes (Middleware, Edge API Routes).
 *
 * Algorithms: HS256 (HMAC-SHA-256) with a symmetric secret.
 *
 * Required environment variable:
 *   JWT_SECRET – a long, random secret string (≥ 32 chars recommended).
 *                Generate one with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
 */

import { jwtVerify, SignJWT, type JWTPayload } from "jose";

// ─── Secret helper ────────────────────────────────────────────────────────────

/**
 * Lazily reads JWT_SECRET and encodes it for `jose`.
 * Throws a descriptive error at runtime if the variable is missing so the
 * mistake surfaces immediately rather than producing invalid tokens silently.
 */
function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error(
      "[Auth] JWT_SECRET is not defined.\n" +
        "Add JWT_SECRET to your .env.local file.\n" +
        'Generate a secure value with: node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"'
    );
  }
  return new TextEncoder().encode(secret);
}

// ─── Sign ─────────────────────────────────────────────────────────────────────

export interface AdminJwtPayload extends JWTPayload {
  /** Identifies the authenticated entity (admin email). */
  sub: string;
  /** Role tag – useful for future RBAC expansion. */
  role: "admin";
}

/**
 * Signs a JWT for the Admin role.
 *
 * @param payload   Custom claims to embed (sub, role, …).
 * @param expiresIn Duration string accepted by `jose` (default: "1d").
 * @returns         Signed, compact JWT string.
 */
export async function signAdminJwt(
  payload: Omit<AdminJwtPayload, "iat" | "exp">,
  expiresIn: string = "1d"
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecret());
}

// ─── Verify ───────────────────────────────────────────────────────────────────

/**
 * Verifies a JWT and returns its payload.
 * Throws if the token is invalid, expired, or the signature doesn't match.
 *
 * @param token  Compact JWT string (from cookie, header, etc.).
 * @returns      Decoded and verified payload.
 */
export async function verifyAdminJwt(token: string): Promise<AdminJwtPayload> {
  const { payload } = await jwtVerify(token, getSecret());
  return payload as AdminJwtPayload;
}

