import "server-only";
import { createHmac } from "node:crypto";
import { getAdminDb } from "./firebase-admin";

const COLLECTION = "securityRateLimits";

export type RateLimitOptions = {
  /** Stable endpoint bucket, e.g. "booking" or "tracking". */
  key: string;
  limit: number;
  windowMs: number;
  /** Verified user ID for authenticated endpoints; never pass an untrusted body value. */
  identity?: string;
};

export type RateLimitResult =
  | { kind: "allowed" }
  | { kind: "limited"; retryAfterSeconds: number }
  | { kind: "unavailable" };

function clientAddress(request: Request): string {
  // Vercel/Cloudflare overwrite these platform headers. For forwarded-for, use the
  // final hop because managed proxies append the connecting client address.
  const direct = request.headers.get("x-real-ip") ?? request.headers.get("cf-connecting-ip");
  if (direct?.trim()) return direct.trim().slice(0, 100);
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded.split(",");
    const last = hops[hops.length - 1]?.trim();
    if (last) return last.slice(0, 100);
  }
  return "unknown";
}

function rateLimitSecret(): string | null {
  // Use a dedicated secret when configured. Otherwise derive the HMAC key from the
  // server-only Firebase service-account value; raw addresses are never stored.
  return process.env.RATE_LIMIT_SECRET?.trim()
    || process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()
    || null;
}

/** Atomic Firestore fixed-window limiter. Stores only an HMAC of endpoint + client identity. */
export async function checkRateLimit(
  request: Request,
  options: RateLimitOptions,
  now = Date.now(),
): Promise<RateLimitResult> {
  if (!Number.isSafeInteger(options.limit) || options.limit < 1
    || !Number.isSafeInteger(options.windowMs) || options.windowMs < 1
    || !/^[a-z0-9-]{1,40}$/.test(options.key)) return { kind: "unavailable" };

  const secret = rateLimitSecret();
  if (!secret) return { kind: "unavailable" };

  try {
    const db = await getAdminDb();
    if (!db) return { kind: "unavailable" };

    const identity = `${options.key}| ${clientAddress(request)} | ${options.identity ?? "guest"}`;
    const id = createHmac("sha256", secret).update(identity).digest("hex");
    const ref = db.collection(COLLECTION).doc(id);

    return await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ref);
      const data = snapshot.exists ? snapshot.data() : undefined;
      const startedAt = typeof data?.windowStartedAt === "number" ? data.windowStartedAt : 0;
      const count = typeof data?.count === "number" ? data.count : 0;
      const expired = !snapshot.exists || now < startedAt || now - startedAt >= options.windowMs;

      if (!expired && count >= options.limit) {
        return {
          kind: "limited" as const,
          retryAfterSeconds: Math.max(1, Math.ceil((startedAt + options.windowMs - now) / 1000)),
        };
      }

      transaction.set(ref, {
        windowStartedAt: expired ? now : startedAt,
        count: expired ? 1 : count + 1,
        expiresAt: new Date(now + options.windowMs * 2),
        updatedAt: new Date(now),
      });
      return { kind: "allowed" as const };
    });
  } catch (error) {
    console.error("Rate limit check failed", error);
    return { kind: "unavailable" };
  }
}

/** Standard no-store response. Fail closed if the limiter store is unavailable. */
export async function rateLimitResponse(request: Request, options: RateLimitOptions) {
  const result = await checkRateLimit(request, options);
  if (result.kind === "allowed") return null;
  const { NextResponse } = await import("next/server");
  if (result.kind === "limited") {
    return NextResponse.json(
      { kind: "rate-limited", error: "Too many requests. Please try again shortly." },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(result.retryAfterSeconds) } },
    );
  }
  return NextResponse.json(
    { kind: "temporarily-unavailable", error: "This service is temporarily unavailable. Please try again shortly." },
    { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "30" } },
  );
}
