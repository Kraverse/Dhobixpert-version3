import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth-policy";
import { userFromRequest } from "@/lib/session";
import { validateProfileEdit } from "@/lib/customers";
import { loadProfile, saveProfile } from "@/lib/customers-server";
import { rateLimitResponse } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/read-json-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

/** GET: load only the signed-in customer's saved details for booking prefill. */
export async function GET(request: Request) {
  const user = await userFromRequest(request);
  if (!user) return NextResponse.json({ kind: "unauthenticated" }, { status: 401, headers: noStore });
  const limited = await rateLimitResponse(request, { key: "profile-read", limit: 20, windowMs: 5 * 60_000, identity: user.uid });
  if (limited) return limited;

  const result = await loadProfile(user.uid);
  if (result.kind === "ok") {
    return NextResponse.json({ kind: "ok", name: result.name, profile: result.profile }, { headers: noStore });
  }
  if (result.kind === "missing") {
    return NextResponse.json({ kind: "missing" }, { status: 404, headers: noStore });
  }
  return NextResponse.json({ kind: "unavailable" }, { status: 503, headers: noStore });
}

/**
 * POST: a signed-in customer edits their own profile. The uid comes only from the verified
 * session. The body may set name, phone, address and PIN; anything else is ignored.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore });
  const user = await userFromRequest(request);
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401, headers: noStore });
  const limited = await rateLimitResponse(request, { key: "profile-write", limit: 10, windowMs: 5 * 60_000, identity: user.uid });
  if (limited) return limited;

  const parsed = await readJsonBody(request, 8_192);
  if (parsed.kind === "too-large") return NextResponse.json({ error: "too-large" }, { status: 413, headers: noStore });
  if (parsed.kind === "invalid" || !parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
    return NextResponse.json({ error: "invalid-body" }, { status: 400, headers: noStore });
  }

  const checked = validateProfileEdit(parsed.value as Record<string, unknown>);
  if (!checked.ok) {
    return NextResponse.json({ kind: "invalid", errors: checked.errors }, { status: 422, headers: noStore });
  }

  const result = await saveProfile(user.uid, checked.value);
  if (result.kind === "ok") return NextResponse.json({ kind: "saved" }, { headers: noStore });
  if (result.kind === "missing") return NextResponse.json({ kind: "missing" }, { status: 404, headers: noStore });
  if (result.kind === "unavailable") return NextResponse.json({ kind: "unavailable" }, { status: 503, headers: noStore });
  return NextResponse.json({ kind: "failed" }, { status: 500, headers: noStore });
}
