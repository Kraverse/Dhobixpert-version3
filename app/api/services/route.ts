import { NextResponse } from "next/server";
import { getPublicServiceCatalog } from "@/lib/service-catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const services = await getPublicServiceCatalog();
  return NextResponse.json({ kind: "ok", services }, {
    headers: { "Cache-Control": "no-store" },
  });
}
