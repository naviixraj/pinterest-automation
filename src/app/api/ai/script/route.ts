import { NextResponse } from "next/server";
import { generateVideoBlueprint } from "@/lib/ai";
import { readStore } from "@/lib/storage";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    productName?: string;
    instagramUrl?: string;
    caption?: string;
    priceHint?: string;
    slideCount?: number;
  };

  const productName = (body.productName || "").trim();
  if (!productName) {
    return NextResponse.json(
      { error: "Enter a product name first so AI can write your video script." },
      { status: 400 }
    );
  }

  const store = await readStore();
  const blueprint = await generateVideoBlueprint({
    productName,
    instagramUrl: body.instagramUrl,
    caption: body.caption,
    priceHint: body.priceHint,
    slideCount: Number(body.slideCount || 3),
    marketplace: store.settings.amazonMarketplace,
    geminiApiKey: store.settings.geminiApiKey,
    geminiModel: store.settings.geminiModel,
  });

  return NextResponse.json({
    ...blueprint,
    defaultDisclosure: store.settings.defaultDisclosure,
  });
}
