import { NextResponse } from "next/server";
import { buildAmazonAffiliateLink } from "@/lib/amazon";
import { readStore } from "@/lib/storage";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    rawUrl?: string;
    keyword?: string;
  };
  const store = await readStore();

  const result = buildAmazonAffiliateLink({
    rawUrl: body.rawUrl,
    keyword: body.keyword,
    associateTag: store.settings.amazonAssociateTag,
    marketplace: store.settings.amazonMarketplace,
  });

  return NextResponse.json(result);
}
