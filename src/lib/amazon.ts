export type AmazonMarketplace = "amazon.in" | "amazon.com" | "amazon.co.uk";

export function extractAsin(input: string): string | null {
  const trimmed = input.trim();
  if (/^[A-Z0-9]{10}$/i.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  const patterns = [
    /\/dp\/([A-Z0-9]{10})/i,
    /\/gp\/product\/([A-Z0-9]{10})/i,
    /\/gp\/aw\/d\/([A-Z0-9]{10})/i,
    /\/product\/([A-Z0-9]{10})/i,
    /[?&]asin=([A-Z0-9]{10})/i,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m?.[1]) return m[1].toUpperCase();
  }
  return null;
}

export function isShortAmazonUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl.trim());
    return ["amzn.to", "amzn.in", "a.co"].some(
      (host) => u.hostname === host || u.hostname.endsWith(`.${host}`)
    );
  } catch {
    return false;
  }
}

export function buildAmazonSearchUrl(
  keyword: string,
  associateTag: string,
  marketplace: AmazonMarketplace = "amazon.in"
): string {
  const u = new URL(`https://www.${marketplace}/s`);
  u.searchParams.set("k", keyword.trim());
  if (associateTag.trim()) {
    u.searchParams.set("tag", associateTag.trim());
  }
  return u.toString();
}

export interface TaggedAmazonResult {
  affiliateUrl: string;
  searchUrl: string;
  asin: string | null;
  marketplace: AmazonMarketplace;
  hasTag: boolean;
  isShortUrl: boolean;
  note?: string;
}

export function buildAmazonAffiliateLink(params: {
  rawUrl?: string;
  keyword?: string;
  associateTag: string;
  marketplace: AmazonMarketplace;
}): TaggedAmazonResult {
  const tag = params.associateTag.trim();
  const marketplace = params.marketplace || "amazon.in";
  const rawUrl = (params.rawUrl || "").trim();
  const keyword = (params.keyword || "").trim();
  const searchUrl = keyword
    ? buildAmazonSearchUrl(keyword, tag, marketplace)
    : `https://www.${marketplace}`;

  if (!rawUrl) {
    return {
      affiliateUrl: searchUrl,
      searchUrl,
      asin: null,
      marketplace,
      hasTag: Boolean(tag),
      isShortUrl: false,
      note: tag
        ? "Built a tagged search link. Paste an exact product URL for a higher-converting direct link."
        : "Set your Amazon Associate Tag in Settings to append ?tag= automatically.",
    };
  }

  if (isShortAmazonUrl(rawUrl)) {
    return {
      affiliateUrl: rawUrl,
      searchUrl,
      asin: null,
      marketplace,
      hasTag: true,
      isShortUrl: true,
      note: "Short Amazon link detected (e.g. amzn.to / amzn.in). Verify it already belongs to your Associates account.",
    };
  }

  const asin = extractAsin(rawUrl);
  if (asin) {
    const cleanUrl = new URL(`https://www.${marketplace}/dp/${asin}`);
    if (tag) cleanUrl.searchParams.set("tag", tag);
    cleanUrl.searchParams.set("linkCode", "ll1");
    return {
      affiliateUrl: cleanUrl.toString(),
      searchUrl,
      asin,
      marketplace,
      hasTag: Boolean(tag),
      isShortUrl: false,
      note: tag
        ? `Clean direct affiliate link generated for ASIN ${asin}.`
        : `ASIN ${asin} detected. Add your Amazon Associate Tag in Settings to earn commissions.`,
    };
  }

  try {
    const parsed = new URL(rawUrl);
    if (!parsed.hostname.includes("amazon.")) {
      return {
        affiliateUrl: rawUrl,
        searchUrl,
        asin: null,
        marketplace,
        hasTag: false,
        isShortUrl: false,
        note: "This URL does not look like an Amazon product URL.",
      };
    }
    if (tag) {
      parsed.searchParams.set("tag", tag);
    }
    return {
      affiliateUrl: parsed.toString(),
      searchUrl,
      asin: null,
      marketplace,
      hasTag: Boolean(tag),
      isShortUrl: false,
      note: tag
        ? "Appended your Associate Tag to the Amazon URL."
        : "Add your Amazon Associate Tag in Settings to append ?tag= automatically.",
    };
  } catch {
    return {
      affiliateUrl: searchUrl,
      searchUrl,
      asin: null,
      marketplace,
      hasTag: Boolean(tag),
      isShortUrl: false,
      note: "Could not parse the product URL; generated a keyword search link instead.",
    };
  }
}
