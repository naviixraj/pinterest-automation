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

export interface VideoScene {
  label: string;
  headline: string;
  subline: string;
}

export interface GeneratedVideoBlueprint {
  hookText: string;
  priceTag: string;
  ctaText: string;
  scenes: VideoScene[];
  seo: GeneratedPinCopy;
  source: "gemini" | "template";
  note: string;
}

function buildTemplateBlueprint(params: {
  productName: string;
  caption?: string;
  priceHint?: string;
  slideCount: number;
  marketplace: string;
}): GeneratedVideoBlueprint {
  const name = params.productName.trim() || "Trending Amazon Find";
  const priceTag = params.priceHint?.trim() || "Great Deal";
  const marketLabel = params.marketplace === "amazon.in" ? "Amazon.in" : "Amazon";
  const rawNotes = (params.caption || "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[#@]\S+/g, "")
    .trim();
  const shortNote = rawNotes ? clamp(rawNotes, 64) : "Upgrade your daily routine easily";

  const pool: VideoScene[] = [
    {
      label: "Hook",
      headline: `VIRAL ${marketLabel.toUpperCase()} FIND 🔥`,
      subline: name,
    },
    {
      label: "Benefit",
      headline: "Why Everyone Loves It",
      subline: shortNote,
    },
    {
      label: "Value",
      headline: `Worth Every Rupee ✨`,
      subline: `Check latest price (${priceTag})`,
    },
    {
      label: "Details",
      headline: "Clean • Practical • Smart",
      subline: `Top pick on ${marketLabel}`,
    },
    {
      label: "CTA",
      headline: "Don't Miss This Deal",
      subline: `Tap link to shop on ${marketLabel}`,
    },
    {
      label: "Bonus",
      headline: "Save This Pin For Later",
      subline: name,
    },
  ];

  const count = Math.min(Math.max(params.slideCount || 3, 1), 6);
  const scenes = pool.slice(0, count);
  if (count >= 2 && scenes[scenes.length - 1].label !== "CTA") {
    scenes[scenes.length - 1] = pool[4];
  }

  return {
    hookText: scenes[0].headline,
    priceTag,
    ctaText: `Tap Link to Shop on ${marketLabel}`,
    scenes,
    seo: buildTemplateCopy({
      productName: name,
      caption: params.caption,
      marketplace: params.marketplace,
      tone: "urgent",
    }),
    source: "template",
    note: "Generated with built-in viral Reel script template. Add a Gemini API key in Settings for custom AI scripting.",
  };
}

export async function generateVideoBlueprint(params: {
  productName: string;
  instagramUrl?: string;
  caption?: string;
  priceHint?: string;
  slideCount: number;
  marketplace: string;
  geminiApiKey?: string;
  geminiModel?: string;
}): Promise<GeneratedVideoBlueprint> {
  const apiKey = (params.geminiApiKey || "").trim();
  const model = (params.geminiModel || "gemini-2.5-flash").trim();
  const slideCount = Math.min(Math.max(params.slideCount || 3, 1), 6);

  if (!apiKey) {
    return buildTemplateBlueprint({
      productName: params.productName,
      caption: params.caption,
      priceHint: params.priceHint,
      slideCount,
      marketplace: params.marketplace,
    });
  }

  const prompt = `You are a viral short-form video strategist & Pinterest SEO writer for ${params.marketplace} affiliate marketing.
Use the reference Instagram Reel notes to write an ORIGINAL, high-converting ${slideCount}-scene vertical video script (NO copyright copying — fresh hook & wording) plus matching Pinterest SEO copy.

Product Name: ${params.productName}
Reference IG Reel URL: ${params.instagramUrl || "N/A"}
Reference Caption / Hook Notes: ${params.caption || "N/A"}
Price / Deal Hint: ${params.priceHint || "Under ₹999"}
Number of Video Slides: ${slideCount}

Return ONLY valid JSON with these exact keys:
{
  "hookText": "Bold top hook under 32 characters (e.g. 'STOP SCROLLING FOR THIS 🔥')",
  "priceTag": "Short badge under 16 characters (e.g. 'Under ₹499')",
  "ctaText": "Short CTA button text under 32 characters (e.g. 'Tap Link to Shop on Amazon.in')",
  "scenes": [
    {
      "label": "Hook | Problem | Benefit | Value | CTA",
      "headline": "Short punchy slide headline (max 32 chars)",
      "subline": "Short supporting line (max 56 chars)"
    }
  ],
  "title": "SEO Pinterest title, max 95 characters, no hashtags",
  "description": "Helpful Pinterest description, 200-380 characters, natural keywords + CTA. No hashtags or disclosure.",
  "hashtags": ["6 relevant lowercase hashtags starting with #"],
  "altText": "Concise descriptive alt text, max 200 characters"
}

Ensure "scenes" has exactly ${slideCount} items, with scene 1 as a strong Hook and the last scene as a clear CTA (when ${slideCount} >= 2).`;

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
          temperature: 0.75,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        ...buildTemplateBlueprint({
          productName: params.productName,
          caption: params.caption,
          priceHint: params.priceHint,
          slideCount,
          marketplace: params.marketplace,
        }),
        note: `Gemini API returned HTTP ${res.status}. Used built-in viral script template. (${errText.slice(0, 120)})`,
      };
    }

    const data = await res.json();
    const rawText: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(rawText) as Partial<{
      hookText: string;
      priceTag: string;
      ctaText: string;
      scenes: Array<Partial<VideoScene>>;
      title: string;
      description: string;
      hashtags: string[];
      altText: string;
    }>;

    const fallback = buildTemplateBlueprint({
      productName: params.productName,
      caption: params.caption,
      priceHint: params.priceHint,
      slideCount,
      marketplace: params.marketplace,
    });

    const parsedScenes = Array.isArray(parsed.scenes)
      ? parsed.scenes.slice(0, slideCount).map((sc, i) => ({
          label: clamp(sc.label || fallback.scenes[i]?.label || `Scene ${i + 1}`, 16),
          headline: clamp(sc.headline || fallback.scenes[i]?.headline || params.productName, 36),
          subline: clamp(sc.subline || fallback.scenes[i]?.subline || "", 64),
        }))
      : fallback.scenes;

    while (parsedScenes.length < slideCount) {
      parsedScenes.push(fallback.scenes[parsedScenes.length] || fallback.scenes[0]);
    }

    const cleanTags = Array.isArray(parsed.hashtags)
      ? parsed.hashtags
          .map((t) => String(t).trim())
          .filter(Boolean)
          .map((t) => (t.startsWith("#") ? t : `#${t}`))
          .slice(0, 8)
      : fallback.seo.hashtags;

    return {
      hookText: clamp(parsed.hookText || fallback.hookText, 38),
      priceTag: clamp(parsed.priceTag || fallback.priceTag, 20),
      ctaText: clamp(parsed.ctaText || fallback.ctaText, 36),
      scenes: parsedScenes,
      seo: {
        title: clamp(parsed.title || fallback.seo.title, 100),
        description: clamp(parsed.description || fallback.seo.description, 420),
        hashtags: cleanTags.length > 0 ? cleanTags : fallback.seo.hashtags,
        altText: clamp(parsed.altText || fallback.seo.altText, 480),
        source: "gemini",
        note: `Script & SEO generated with ${model}.`,
      },
      source: "gemini",
      note: `Original ${slideCount}-scene script & SEO pack generated with ${model}.`,
    };
  } catch (err) {
    return {
      ...buildTemplateBlueprint({
        productName: params.productName,
        caption: params.caption,
        priceHint: params.priceHint,
        slideCount,
        marketplace: params.marketplace,
      }),
      note: `Could not reach Gemini API (${
        err instanceof Error ? err.message : "unknown error"
      }). Used built-in viral script template.`,
    };
  }
}
