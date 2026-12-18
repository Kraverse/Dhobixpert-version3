import { NextResponse } from "next/server";
import { getPublicServiceCatalog } from "@/lib/service-catalog";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const services = await getPublicServiceCatalog();
  return NextResponse.json({ kind: "ok", services: services.filter((service) => service.enabled) }, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
