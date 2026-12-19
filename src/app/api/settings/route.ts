import { NextResponse } from "next/server";
import { readStore, toPublicSettings, writeStore } from "@/lib/storage";

export async function GET() {
  const store = await readStore();
  return NextResponse.json(toPublicSettings(store.settings));
}

export async function PUT(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const store = await readStore();
  const s = store.settings;

  if (typeof body.amazonAssociateTag === "string") {
    s.amazonAssociateTag = body.amazonAssociateTag.trim();
  }
  if (
    body.amazonMarketplace === "amazon.in" ||
    body.amazonMarketplace === "amazon.com" ||
    body.amazonMarketplace === "amazon.co.uk"
  ) {
    s.amazonMarketplace = body.amazonMarketplace;
  }
  if (typeof body.defaultDisclosure === "string") {
    s.defaultDisclosure = body.defaultDisclosure.trim();
  }
  if (typeof body.geminiModel === "string" && body.geminiModel.trim()) {
    s.geminiModel = body.geminiModel.trim();
  }
  if (typeof body.geminiApiKey === "string") {
    s.geminiApiKey = body.geminiApiKey.trim();
  }
  if (body.clearGeminiApiKey === true) {
    s.geminiApiKey = "";
  }
  if (typeof body.pinterestAccessToken === "string") {
    s.pinterestAccessToken = body.pinterestAccessToken.trim();
  }
  if (body.clearPinterestToken === true) {
    s.pinterestAccessToken = "";
  }
  if (typeof body.pinterestSandbox === "boolean") {
    s.pinterestSandbox = body.pinterestSandbox;
  }
  if (typeof body.defaultBoardId === "string") {
    s.defaultBoardId = body.defaultBoardId.trim();
  }
  if (typeof body.defaultBoardName === "string") {
    s.defaultBoardName = body.defaultBoardName.trim();
  }
  if (typeof body.dryRunMode === "boolean") {
    s.dryRunMode = body.dryRunMode;
  }

  await writeStore(store);
  return NextResponse.json(toPublicSettings(s));
}
