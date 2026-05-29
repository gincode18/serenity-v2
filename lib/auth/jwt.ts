import { SignJWT, jwtVerify, type JWTPayload } from "jose";

// Lazy-init the signing key so `next build` (which imports every route module
// during page-data collection, without runtime env vars) doesn't throw at
// module load. Validation still fires the first time a session is created or
// verified — i.e. immediately at runtime if the env is misconfigured.
let cachedKey: Uint8Array | null = null;

function getKey(): Uint8Array {
  if (cachedKey) return cachedKey;
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET must be set and at least 32 chars. Generate one with `openssl rand -base64 32`.",
    );
  }
  cachedKey = new TextEncoder().encode(secret);
  return cachedKey;
}

export const SESSION_COOKIE = "session";
export const SESSION_DAYS = 7;
export const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

export type SessionPayload = JWTPayload & {
  userId: string;
  email: string;
};

export async function encrypt(payload: SessionPayload, expiresAt: Date): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(getKey());
}

export async function decrypt(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify<SessionPayload>(token, getKey(), {
      algorithms: ["HS256"],
    });
    return payload;
  } catch {
    return null;
  }
}
