import { NextResponse } from "next/server";
import { getPublicServiceCatalog } from "@/lib/service-catalog";

export const runtime = "nodejs";
// Public prices change infrequently; cache at the edge and revalidate every minute.
export const revalidate = 60;

export async function GET() {
  const services = await getPublicServiceCatalog();
  return NextResponse.json({ kind: "ok", services }, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
