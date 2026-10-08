import { NextResponse } from "next/server";

/** Liveness for Railway. Keep cheap — do not open the DB here. */
export function GET() {
  return NextResponse.json({ ok: true as const });
}
