import { NextResponse } from "next/server";
import { userFromRequest } from "@/lib/session";
import { publicUser } from "@/lib/session-core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET: who is signed in, read from the server-side session. Used to restore state after a refresh. */
export async function GET(request: Request) {
  const user = await userFromRequest(request);
  return NextResponse.json({ user: user ? publicUser(user) : null }, { headers: { "Cache-Control": "no-store" } });
}
