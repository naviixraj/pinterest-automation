import { NextResponse } from "next/server";
import { deletePin, getPinById, upsertPin } from "@/lib/storage";
import type { PinDraft } from "@/lib/types";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const pin = await getPinById(id);
  if (!pin) {
    return NextResponse.json({ error: "Pin not found" }, { status: 404 });
  }
  return NextResponse.json({ pin });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const existing = await getPinById(id);
  if (!existing) {
    return NextResponse.json({ error: "Pin not found" }, { status: 404 });
  }
  const body = (await req.json().catch(() => ({}))) as Partial<PinDraft>;
  const updated: PinDraft = {
    ...existing,
    ...body,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  await upsertPin(updated);
  return NextResponse.json({ pin: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const removed = await deletePin(id);
  if (!removed) {
    return NextResponse.json({ error: "Pin not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
