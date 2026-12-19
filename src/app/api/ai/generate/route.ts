import { NextResponse } from "next/server";
import { generatePinCopy } from "@/lib/ai";
import { readStore } from "@/lib/storage";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    productName?: string;
    keyword?: string;
    caption?: string;
    tone?: string;
  };

  if (!body.productName?.trim() && !body.keyword?.trim()) {
    return NextResponse.json(
      { error: "Provide a product name or keyword first." },
      { status: 400 }
    );
  }

  const store = await readStore();
  const result = await generatePinCopy({
    productName: (body.productName || body.keyword || "").trim(),
    keyword: body.keyword,
    caption: body.caption,
    marketplace: store.settings.amazonMarketplace,
    tone: body.tone || "engaging",
    geminiApiKey: store.settings.geminiApiKey,
    geminiModel: store.settings.geminiModel,
  });

  return NextResponse.json({
    ...result,
    defaultDisclosure: store.settings.defaultDisclosure,
  });
}
