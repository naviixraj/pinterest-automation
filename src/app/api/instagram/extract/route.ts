import { NextResponse } from "next/server";
import { extractInstagramContext } from "@/lib/instagram";
import { buildAmazonSearchUrl } from "@/lib/amazon";
import { readStore } from "@/lib/storage";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    instagramUrl?: string;
    keyword?: string;
    caption?: string;
  };

  const store = await readStore();
  const result = await extractInstagramContext({
    instagramUrl: body.instagramUrl,
    keyword: body.keyword,
    caption: body.caption,
  });

  const searchLinks = result.suggestedKeywords.map((kw) => ({
    keyword: kw,
    amazonUrl: buildAmazonSearchUrl(
      kw,
      store.settings.amazonAssociateTag,
      store.settings.amazonMarketplace
    ),
  }));

  return NextResponse.json({
    ...result,
    searchLinks,
    marketplace: store.settings.amazonMarketplace,
  });
}
