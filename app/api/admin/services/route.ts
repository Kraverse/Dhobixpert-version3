import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth-policy";
import { requireAdminApi } from "@/lib/session";
import { getManagedServiceCatalog, saveManagedServiceCatalog } from "@/lib/service-catalog";
import { validateServiceSettings } from "@/lib/service-catalog-core";
import { rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;
  const limited = await rateLimitResponse(request, { key: "admin-services-read", limit: 30, windowMs: 60_000, identity: guard.user.email });
  if (limited) return limited;
  const result = await getManagedServiceCatalog();
  const status = result.kind === "ok" ? 200 : result.kind === "not-connected" ? 503 : 500;
  return NextResponse.json(result, { status, headers: noStore });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore });
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;
  const limited = await rateLimitResponse(request, { key: "admin-services-write", limit: 10, windowMs: 60_000, identity: guard.user.email });
  if (limited) return limited;

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: noStore });
  }
  const settings = (body as { services?: unknown } | null)?.services;
  if (!validateServiceSettings(settings)) {
    return NextResponse.json({ kind: "invalid" }, { status: 422, headers: noStore });
  }

  const result = await saveManagedServiceCatalog(settings, guard.user.email);
  const status = result.kind === "ok" ? 200 : result.kind === "not-connected" ? 503 : 500;
  return NextResponse.json(result, { status, headers: noStore });
}
