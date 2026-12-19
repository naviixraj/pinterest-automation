export interface InstagramExtractResult {
  validUrl: boolean;
  normalizedUrl: string;
  shortcode: string | null;
  type: "reel" | "post" | "tv" | "unknown";
  caption: string;
  suggestedTitle: string;
  thumbnailUrl: string;
  suggestedKeywords: string[];
  fetchStatus: "fetched" | "manual_needed" | "keyword_only";
  message: string;
}

export function parseInstagramUrl(raw: string): {
  valid: boolean;
  normalizedUrl: string;
  shortcode: string | null;
  type: "reel" | "post" | "tv" | "unknown";
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalizedUrl: "", shortcode: null, type: "unknown" };
  }
  try {
    const u = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    if (!u.hostname.includes("instagram.com")) {
      return { valid: false, normalizedUrl: trimmed, shortcode: null, type: "unknown" };
    }
    const match = u.pathname.match(/\/(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (!match) {
      return { valid: false, normalizedUrl: u.toString(), shortcode: null, type: "unknown" };
    }
    const rawType = match[1].toLowerCase();
    const shortcode = match[2];
    const type: "reel" | "post" | "tv" =
      rawType === "reel" || rawType === "reels"
        ? "reel"
        : rawType === "tv"
          ? "tv"
          : "post";
    return {
      valid: true,
      normalizedUrl: `https://www.instagram.com/${type === "post" ? "p" : type}/${shortcode}/`,
      shortcode,
      type,
    };
  } catch {
    return { valid: false, normalizedUrl: trimmed, shortcode: null, type: "unknown" };
  }
}

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function extractMeta(html: string, property: string): string {
  const re1 = new RegExp(
    `<meta[^>]+property=["']${property}["'][^>]+content=["']([^"']*)["']`,
    "i"
  );
  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']*)["'][^>]+property=["']${property}["']`,
    "i"
  );
  const match = html.match(re1) || html.match(re2);
  return match?.[1] ? decodeHtml(match[1].trim()) : "";
}

export function buildSuggestedKeywords(text: string): string[] {
  const stop = new Set([
    "the",
    "and",
    "for",
    "with",
    "that",
    "this",
    "from",
    "your",
    "you",
    "are",
    "was",
    "have",
    "has",
    "link",
    "bio",
    "comment",
    "dm",
    "follow",
    "likes",
    "comments",
    "instagram",
    "reel",
    "reels",
    "viral",
    "must",
    "best",
    "amazon",
    "finds",
    "india",
    "shop",
    "buy",
    "check",
    "out",
    "just",
    "love",
    "really",
    "like",
    "will",
    "get",
    "got",
    "now",
    "here",
    "video",
  ]);
  const cleaned = text
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[@#]/g, " ")
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .toLowerCase();
  const words = cleaned
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stop.has(w) && !/^\d+$/.test(w));

  const unique: string[] = [];
  for (const w of words) {
    if (!unique.includes(w)) unique.push(w);
  }

  const phrases: string[] = [];
  if (unique.length >= 2) phrases.push(unique.slice(0, 3).join(" "));
  if (unique.length >= 4) phrases.push(unique.slice(1, 4).join(" "));
  for (const w of unique.slice(0, 3)) {
    phrases.push(`${w} organizer`);
  }
  const base = text.trim();
  if (base && base.length <= 60 && !phrases.includes(base)) {
    phrases.unshift(base);
  }
  return Array.from(new Set(phrases.map((p) => p.trim()).filter(Boolean))).slice(
    0,
    5
  );
}

export async function extractInstagramContext(params: {
  instagramUrl?: string;
  keyword?: string;
  caption?: string;
}): Promise<InstagramExtractResult> {
  const rawUrl = (params.instagramUrl || "").trim();
  const keyword = (params.keyword || "").trim();
  const manualCaption = (params.caption || "").trim();

  if (!rawUrl) {
    const kwText = keyword || manualCaption;
    return {
      validUrl: false,
      normalizedUrl: "",
      shortcode: null,
      type: "unknown",
      caption: manualCaption,
      suggestedTitle: keyword,
      thumbnailUrl: "",
      suggestedKeywords: kwText
        ? Array.from(
            new Set([
              kwText,
              `${kwText} under 500`,
              `${kwText} best seller`,
              `${kwText} aesthetic`,
            ])
          ).slice(0, 4)
        : [],
      fetchStatus: "keyword_only",
      message: "Generated Amazon.in search ideas from your keyword.",
    };
  }

  const parsed = parseInstagramUrl(rawUrl);
  if (!parsed.valid) {
    return {
      validUrl: false,
      normalizedUrl: rawUrl,
      shortcode: null,
      type: "unknown",
      caption: manualCaption,
      suggestedTitle: keyword,
      thumbnailUrl: "",
      suggestedKeywords: keyword ? [keyword] : [],
      fetchStatus: "manual_needed",
      message:
        "That doesn't look like a standard Instagram Reel/Post URL. Paste the link like instagram.com/reel/SHORTCODE/ or continue with a keyword.",
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(parsed.normalizedUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; PinFlowStudio/1.0; +https://localhost)",
        Accept: "text/html",
      },
    });
    clearTimeout(timer);

    if (res.ok) {
      const html = await res.text();
      const ogTitle = extractMeta(html, "og:title");
      const ogDesc = extractMeta(html, "og:description");
      const ogImage = extractMeta(html, "og:image");
      const combined = [manualCaption, ogDesc, ogTitle].filter(Boolean).join(" ");

      if (ogDesc || ogImage) {
        return {
          validUrl: true,
          normalizedUrl: parsed.normalizedUrl,
          shortcode: parsed.shortcode,
          type: parsed.type,
          caption: manualCaption || ogDesc,
          suggestedTitle: ogTitle || keyword,
          thumbnailUrl: ogImage,
          suggestedKeywords: buildSuggestedKeywords(
            keyword ? `${keyword} ${combined}` : combined
          ),
          fetchStatus: "fetched",
          message: "Fetched public metadata from the Instagram URL.",
        };
      }
    }
  } catch {
    // Expected when Instagram blocks unauthenticated requests or network is offline
  }

  return {
    validUrl: true,
    normalizedUrl: parsed.normalizedUrl,
    shortcode: parsed.shortcode,
    type: parsed.type,
    caption: manualCaption,
    suggestedTitle: keyword,
    thumbnailUrl: "",
    suggestedKeywords: buildSuggestedKeywords(
      [keyword, manualCaption].filter(Boolean).join(" ")
    ),
    fetchStatus: "manual_needed",
    message:
      "Instagram restricted automatic metadata fetching for this link. Paste the product name or caption below and attach your own/licensed image or video.",
  };
}
