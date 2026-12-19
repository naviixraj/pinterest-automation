import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getPins, readStore, upsertPin } from "@/lib/storage";
import type { PinDraft } from "@/lib/types";

export async function GET() {
  const pins = await getPins();
  return NextResponse.json({ pins });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Partial<PinDraft>;
  const store = await readStore();
  const now = new Date().toISOString();

  const pin: PinDraft = {
    id: body.id || `pin_${randomUUID().slice(0, 8)}`,
    productName: (body.productName || "").trim(),
    keyword: (body.keyword || "").trim(),
    instagramUrl: (body.instagramUrl || "").trim(),
    instagramCaption: (body.instagramCaption || "").trim(),
    amazonRawUrl: (body.amazonRawUrl || "").trim(),
    amazonAsin: body.amazonAsin ?? null,
    amazonAffiliateUrl: (body.amazonAffiliateUrl || "").trim(),
    title: (body.title || "").trim(),
    description: (body.description || "").trim(),
    hashtags: Array.isArray(body.hashtags) ? body.hashtags : [],
    altText: (body.altText || "").trim(),
    includeDisclosure:
      typeof body.includeDisclosure === "boolean" ? body.includeDisclosure : true,
    boardId: (body.boardId || store.settings.defaultBoardId).trim(),
    boardName: (body.boardName || store.settings.defaultBoardName).trim(),
    mediaKind: body.mediaKind || "none",
    mediaUrl: (body.mediaUrl || "").trim(),
    status: body.status || "draft",
    pinterestPinId: body.pinterestPinId,
    pinterestPinUrl: body.pinterestPinUrl,
    errorMessage: body.errorMessage,
    createdAt: body.createdAt || now,
    updatedAt: now,
    publishedAt: body.publishedAt,
  };

  await upsertPin(pin);
  return NextResponse.json({ pin }, { status: 201 });
}
