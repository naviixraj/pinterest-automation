import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { publishPinToPinterest } from "@/lib/pinterest";
import { readStore, upsertPin } from "@/lib/storage";
import type { PinDraft } from "@/lib/types";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Partial<PinDraft>;
  const store = await readStore();
  const now = new Date().toISOString();

  if (!body.title?.trim()) {
    return NextResponse.json(
      { error: "Pin title is required before publishing." },
      { status: 400 }
    );
  }
  if (!body.amazonAffiliateUrl?.trim()) {
    return NextResponse.json(
      { error: "An Amazon affiliate destination link is required." },
      { status: 400 }
    );
  }

  const draft: PinDraft = {
    id: body.id || `pin_${randomUUID().slice(0, 8)}`,
    productName: (body.productName || body.title).trim(),
    keyword: (body.keyword || "").trim(),
    instagramUrl: (body.instagramUrl || "").trim(),
    instagramCaption: (body.instagramCaption || "").trim(),
    amazonRawUrl: (body.amazonRawUrl || "").trim(),
    amazonAsin: body.amazonAsin ?? null,
    amazonAffiliateUrl: body.amazonAffiliateUrl.trim(),
    title: body.title.trim(),
    description: (body.description || "").trim(),
    hashtags: Array.isArray(body.hashtags) ? body.hashtags : [],
    altText: (body.altText || "").trim(),
    includeDisclosure:
      typeof body.includeDisclosure === "boolean" ? body.includeDisclosure : true,
    boardId: (body.boardId || store.settings.defaultBoardId).trim(),
    boardName: (body.boardName || store.settings.defaultBoardName).trim(),
    mediaKind: body.mediaKind || "none",
    mediaUrl: (body.mediaUrl || "").trim(),
    coverImageUrl: body.coverImageUrl ? body.coverImageUrl.trim() : undefined,
    status: "draft",
    createdAt: body.createdAt || now,
    updatedAt: now,
  };

  const result = await publishPinToPinterest(draft, store.settings);

  draft.status = result.status;
  draft.pinterestPinId = result.pinterestPinId;
  draft.pinterestPinUrl = result.pinterestPinUrl;
  draft.errorMessage = result.status === "failed" ? result.message : undefined;
  draft.publishedAt =
    result.status === "published" || result.status === "simulated" ? now : undefined;
  draft.updatedAt = now;

  await upsertPin(draft);

  return NextResponse.json({
    pin: draft,
    result,
  });
}
