import "server-only";
import { createPublicKey, verify as verifySignature } from "node:crypto";

type SupabaseClaims = {
  sub?: unknown;
  iss?: unknown;
  aud?: unknown;
  exp?: unknown;
  iat?: unknown;
  nbf?: unknown;
  role?: unknown;
  email?: unknown;
  app_metadata?: { provider?: unknown; providers?: unknown };
  user_metadata?: { full_name?: unknown; name?: unknown; avatar_url?: unknown };
  is_anonymous?: unknown;
};

type Jwk = JsonWebKey & { kid?: string; alg?: string; use?: string };
type Jwks = { keys?: Jwk[] };

let cachedKeys: Jwk[] | null = null;
let cacheExpiresAt = 0;
let pendingFetch: Promise<Jwk[] | null> | null = null;
const JWKS_TTL_MS = 10 * 60 * 1000;

function decodePart(value: string): unknown {
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
}

async function loadKeys(url: string, force = false): Promise<Jwk[] | null> {
  if (!force && cachedKeys && Date.now() < cacheExpiresAt) return cachedKeys;
  if (pendingFetch) return pendingFetch;

  pendingFetch = (async () => {
    try {
      const response = await fetch(`${url}/auth/v1/.well-known/jwks.json`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!response.ok) return null;
      const body = (await response.json()) as Jwks;
      const keys = Array.isArray(body.keys)
        ? body.keys.filter((key) => key.kid && key.kty === "EC" && key.crv === "P-256" && (!key.alg || key.alg === "ES256") && (!key.use || key.use === "sig"))
        : [];
      if (!keys.length) return null;
      cachedKeys = keys;
      cacheExpiresAt = Date.now() + JWKS_TTL_MS;
      return keys;
    } catch {
      return null;
    } finally {
      pendingFetch = null;
    }
  })();

  return pendingFetch;
}

export type VerifiedSupabaseClaims = {
  uid: string;
  email: string;
  name: string | null;
  picture: string | null;
};

/** Verify ES256 Supabase access tokens locally using the project's public JWKS. */
export async function verifySupabaseAccessToken(
  token: string,
  projectUrl: string,
): Promise<VerifiedSupabaseClaims | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const header = decodePart(parts[0]) as { alg?: unknown; kid?: unknown };
    if (header.alg !== "ES256" || typeof header.kid !== "string" || !header.kid) return null;

    let keys = await loadKeys(projectUrl.replace(/\/$/, ""));
    let jwk = keys?.find((key) => key.kid === header.kid);
    if (!jwk) {
      keys = await loadKeys(projectUrl.replace(/\/$/, ""), true);
      jwk = keys?.find((key) => key.kid === header.kid);
    }
    if (!jwk) return null;

    const signed = Buffer.from(`${parts[0]}.${parts[1]}`, "utf8");
    const signature = Buffer.from(parts[2], "base64url");
    const publicKey = createPublicKey({ key: jwk as unknown as import("node:crypto").JsonWebKey, format: "jwk" });
    if (!verifySignature("sha256", signed, { key: publicKey, dsaEncoding: "ieee-p1363" }, signature)) return null;

    const claims = decodePart(parts[1]) as SupabaseClaims;
    const now = Math.floor(Date.now() / 1000);
    const issuer = `${projectUrl.replace(/\/$/, "")}/auth/v1`;
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    const providers = claims.app_metadata?.providers;
    const hasGoogleProvider =
      claims.app_metadata?.provider === "google" ||
      (Array.isArray(providers) && providers.includes("google"));

    if (
      claims.iss !== issuer ||
      !audiences.includes("authenticated") ||
      claims.role !== "authenticated" ||
      claims.is_anonymous === true ||
      typeof claims.sub !== "string" ||
      typeof claims.email !== "string" ||
      !claims.email.trim() ||
      typeof claims.exp !== "number" ||
      claims.exp <= now ||
      claims.exp > now + 60 * 60 * 24 * 8 ||
      (typeof claims.iat === "number" && claims.iat > now + 30) ||
      (typeof claims.nbf === "number" && claims.nbf > now + 30) ||
      !hasGoogleProvider
    ) {
      return null;
    }

    const meta = claims.user_metadata ?? {};
    return {
      uid: claims.sub,
      email: claims.email,
      name: typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : null,
      picture: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
    };
  } catch {
    return null;
  }
}
