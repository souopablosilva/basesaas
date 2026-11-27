import { captureEvent, captureException } from "@saas/security";
import { NextResponse } from "next/server";

const EVENTS = new Set(["page_view", "client_error"]);

function readString(body: Record<string, unknown>, key: string) {
  const value = body[key];
  return typeof value === "string" ? value : "";
}

function distinctId(value: string) {
  return /^[a-z0-9-]{16,64}$/i.test(value) ? value : "anonymous";
}

function pathOf(value: string) {
  const path = value.split("?")[0] ?? "";
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("@")) return "/";
  return path.replace(/[0-9a-f]{8}-[0-9a-f-]{20,}/gi, ":id").slice(0, 80);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!body || typeof body !== "object") return NextResponse.json({ ok: false }, { status: 400 });
  const record = body as Record<string, unknown>;
  const event = readString(record, "event");
  if (!EVENTS.has(event)) return NextResponse.json({ ok: false }, { status: 400 });

  const extra = { path: pathOf(readString(record, "path")), distinctId: distinctId(readString(record, "distinctId")) };
  if (event === "client_error") {
    captureException(new Error(readString(record, "message") || "client_error"), extra);
  } else {
    captureEvent("page_view", extra);
  }
  return NextResponse.json({ ok: true });
}
