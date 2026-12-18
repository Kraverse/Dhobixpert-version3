import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAdminDb } from "@/lib/firebase-admin";
import { checkRateLimit } from "@/lib/rate-limit";

vi.mock("@/lib/firebase-admin", () => ({ getAdminDb: vi.fn() }));

describe("atomic API rate limiter", () => {
  const set = vi.fn();
  const ref = { id: "hmac-document-id" };
  const doc = vi.fn(() => ref);
  const collection = vi.fn(() => ({ doc }));
  const runTransaction = vi.fn();
  let snapshot: { exists: boolean; data: () => Record<string, unknown> | undefined };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("RATE_LIMIT_SECRET", "test-only-secret");
    snapshot = { exists: false, data: () => undefined };
    runTransaction.mockImplementation(async (callback) => callback({
      get: async () => snapshot,
      set,
    }));
    vi.mocked(getAdminDb).mockResolvedValue({ collection, runTransaction } as never);
  });

  it("allows requests within the configured window and increments atomically", async () => {
    const request = new Request("https://example.test/api/track", { headers: { "x-real-ip": "203.0.113.8" } });
    const first = await checkRateLimit(request, { key: "tracking", limit: 2, windowMs: 60_000 }, 100_000);
    expect(first).toEqual({ kind: "allowed" });
    expect(set).toHaveBeenCalledWith(ref, expect.objectContaining({ windowStartedAt: 100_000, count: 1 }));
  });

  it("blocks requests after the limit and returns a retry delay", async () => {
    snapshot = { exists: true, data: () => ({ windowStartedAt: 100_000, count: 2 }) };
    const request = new Request("https://example.test/api/track", { headers: { "x-real-ip": "203.0.113.8" } });
    const result = await checkRateLimit(request, { key: "tracking", limit: 2, windowMs: 60_000 }, 115_000);
    expect(result).toEqual({ kind: "limited", retryAfterSeconds: 45 });
    expect(set).not.toHaveBeenCalled();
  });

  it("starts a new window after expiry", async () => {
    snapshot = { exists: true, data: () => ({ windowStartedAt: 100_000, count: 2 }) };
    const request = new Request("https://example.test/api/track");
    const result = await checkRateLimit(request, { key: "tracking", limit: 2, windowMs: 60_000 }, 160_000);
    expect(result).toEqual({ kind: "allowed" });
    expect(set).toHaveBeenCalledWith(ref, expect.objectContaining({ windowStartedAt: 160_000, count: 1 }));
  });

  it("fails closed when the limiter database or secret is unavailable", async () => {
    const request = new Request("https://example.test/api/track");
    vi.mocked(getAdminDb).mockResolvedValue(null);
    expect(await checkRateLimit(request, { key: "tracking", limit: 2, windowMs: 60_000 })).toEqual({ kind: "unavailable" });
    vi.stubEnv("RATE_LIMIT_SECRET", "");
    vi.mocked(getAdminDb).mockResolvedValue({ collection, runTransaction } as never);
    expect(await checkRateLimit(request, { key: "tracking", limit: 2, windowMs: 60_000 })).toEqual({ kind: "unavailable" });
  });

  it("rejects invalid limiter policies without touching Firestore", async () => {
    const request = new Request("https://example.test/api/track");
    expect(await checkRateLimit(request, { key: "bad key", limit: 2, windowMs: 60_000 })).toEqual({ kind: "unavailable" });
    expect(getAdminDb).not.toHaveBeenCalled();
  });
});
