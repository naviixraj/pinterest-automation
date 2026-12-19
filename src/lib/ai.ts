export interface GeneratedPinCopy {
  title: string;
  description: string;
  hashtags: string[];
  altText: string;
  source: "gemini" | "template";
  note?: string;
}

function clamp(text: string, max: number): string {
  const clean = text.trim().replace(/\s+/g, " ");
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function buildTemplateCopy(params: {
  productName: string;
  keyword?: string;
  caption?: string;
  marketplace: string;
  tone: string;
}): GeneratedPinCopy {
  const name = params.productName.trim() || params.keyword?.trim() || "Must-Have Amazon Find";
  const baseTagWords = name
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 3)
    .map((w) => `#${w.toLowerCase()}`);

  const hashtags = Array.from(
    new Set([
      "#amazonfinds",
      params.marketplace === "amazon.in" ? "#amazonindia" : "#amazonmusthaves",
      "#viralproducts",
      "#smartshopping",
      "#pinterestfinds",
      ...baseTagWords,
    ])
  ).slice(0, 7);

  const toneLine =
    params.tone === "minimal"
      ? `Clean, practical, and easy to love—${name} is worth checking out.`
      : params.tone === "urgent"
        ? `Trending right now! Don't miss this viral find: ${name}.`
        : `Looking for an upgrade? This ${name} is one of the smartest everyday finds on ${params.marketplace}.`;

  const extra = params.caption
    ? ` ${clamp(params.caption.replace(/https?:\/\/\S+/g, ""), 110)}`
    : "";

  const description = clamp(
    `${toneLine}${extra} Tap the link to check the latest price, reviews, and availability on ${params.marketplace}.`,
    410
  );

  return {
    title: clamp(`${name} | Viral ${params.marketplace === "amazon.in" ? "Amazon India" : "Amazon"} Find`, 100),
    description,
    hashtags,
    altText: clamp(`Product photo of ${name} available on ${params.marketplace}`, 480),
    source: "template",
    note: "Generated with built-in SEO template. Add a Gemini API key in Settings for custom AI copywriting.",
  };
}

export async function generatePinCopy(params: {
  productName: string;
  keyword?: string;
  caption?: string;
  marketplace: string;
  tone?: string;
  geminiApiKey?: string;
  geminiModel?: string;
}): Promise<GeneratedPinCopy> {
  const tone = params.tone || "engaging";
  const apiKey = (params.geminiApiKey || "").trim();
  const model = (params.geminiModel || "gemini-2.5-flash").trim();

  if (!apiKey) {
    return buildTemplateCopy({
      productName: params.productName,
      keyword: params.keyword,
      caption: params.caption,
      marketplace: params.marketplace,
      tone,
    });
  }

  const prompt = `You are a Pinterest SEO copywriter specializing in high-converting Amazon affiliate Pins for ${params.marketplace}.

Product Name: ${params.productName}
Search Keyword: ${params.keyword || params.productName}
Source Notes / IG Caption: ${params.caption || "N/A"}
Tone: ${tone}

Return ONLY valid JSON with these exact keys:
{
  "title": "Catchy SEO Pinterest title, max 95 characters, no hashtags",
  "description": "Helpful, natural Pinterest description, 200-380 characters, includes keyword naturally and a clear call to action to tap the link for price/reviews. Do NOT include hashtags or affiliate disclosure (the app appends both automatically).",
  "hashtags": ["6 relevant lowercase hashtags starting with #"],
  "altText": "Concise descriptive alt text for accessibility, max 200 characters"
}`;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        ...buildTemplateCopy({
          productName: params.productName,
          keyword: params.keyword,
          caption: params.caption,
          marketplace: params.marketplace,
          tone,
        }),
        note: `Gemini API returned HTTP ${res.status}. Fell back to built-in template. (${errText.slice(0, 120)})`,
      };
    }

    const data = await res.json();
    const rawText: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(rawText) as Partial<{
      title: string;
      description: string;
      hashtags: string[];
      altText: string;
    }>;

    const cleanTags = Array.isArray(parsed.hashtags)
      ? parsed.hashtags
          .map((t) => String(t).trim())
          .filter(Boolean)
          .map((t) => (t.startsWith("#") ? t : `#${t}`))
          .slice(0, 8)
      : [];

    return {
      title: clamp(parsed.title || params.productName, 100),
      description: clamp(parsed.description || "", 420),
      hashtags: cleanTags.length > 0 ? cleanTags : ["#amazonfinds", "#amazonindia"],
      altText: clamp(parsed.altText || `Photo of ${params.productName}`, 480),
      source: "gemini",
      note: `Generated with ${model}.`,
    };
  } catch (err) {
    return {
      ...buildTemplateCopy({
        productName: params.productName,
        keyword: params.keyword,
        caption: params.caption,
        marketplace: params.marketplace,
        tone,
      }),
      note: `Could not reach Gemini API (${
        err instanceof Error ? err.message : "unknown error"
      }). Used built-in SEO template.`,
    };
  }
}
