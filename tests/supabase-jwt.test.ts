import { generateKeyPairSync, sign } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { verifySupabaseAccessToken } from "@/lib/supabase-jwt";

const projectUrl = "https://project.supabase.co";
const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "test-key", alg: "ES256", use: "sig" };

function token(overrides: Record<string, unknown> = {}) {
  const header = Buffer.from(JSON.stringify({ alg: "ES256", typ: "JWT", kid: "test-key" })).toString("base64url");
  const claims = {
    iss: projectUrl + "/auth/v1",
    aud: "authenticated",
    role: "authenticated",
    sub: "8f6f5f5c-80e4-4a5d-b79f-1e9f31bcb7e1",
    email: "customer@example.com",
    exp: Math.floor(Date.now() / 1000) + 3600,
    iat: Math.floor(Date.now() / 1000),
    app_metadata: { provider: "google", providers: ["google"] },
    user_metadata: { full_name: "Test Customer", avatar_url: "https://example.com/avatar.png" },
    ...overrides,
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const input = header + "." + payload;
  const signature = sign("sha256", Buffer.from(input), {
    key: privateKey,
    dsaEncoding: "ieee-p1363",
  }).toString("base64url");
  return input + "." + signature;
}

beforeAll(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ keys: [jwk] }), {
    status: 200,
    headers: { "content-type": "application/json" },
  })));
});

describe("Supabase ES256 access-token verification", () => {
  it("verifies a Google-authenticated token locally and maps its profile claims", async () => {
    await expect(verifySupabaseAccessToken(token(), projectUrl)).resolves.toEqual({
      uid: "8f6f5f5c-80e4-4a5d-b79f-1e9f31bcb7e1",
      email: "customer@example.com",
      name: "Test Customer",
      picture: "https://example.com/avatar.png",
    });
  });

  it("rejects a token with a modified signature", async () => {
    const parts = token().split(".");
    parts[2] = Buffer.from("invalid-signature").toString("base64url");
    await expect(verifySupabaseAccessToken(parts.join("."), projectUrl)).resolves.toBeNull();
  });

  it("rejects the wrong issuer and expired tokens", async () => {
    await expect(verifySupabaseAccessToken(token({ iss: "https://attacker.example/auth/v1" }), projectUrl)).resolves.toBeNull();
    await expect(verifySupabaseAccessToken(token({ exp: Math.floor(Date.now() / 1000) - 1 }), projectUrl)).resolves.toBeNull();
  });

  it("rejects non-Google identities and anonymous roles", async () => {
    await expect(verifySupabaseAccessToken(token({ app_metadata: { provider: "email", providers: ["email"] } }), projectUrl)).resolves.toBeNull();
    await expect(verifySupabaseAccessToken(token({ role: "anon" }), projectUrl)).resolves.toBeNull();
  });

  it("rejects HS256 here so legacy tokens must use the Auth-server fallback", async () => {
    const parts = token().split(".");
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    await expect(verifySupabaseAccessToken([header, parts[1], parts[2]].join("."), projectUrl)).resolves.toBeNull();
  });
});
