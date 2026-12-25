"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Film,
  Instagram,
  Link2,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import type { PinterestBoard, PublicSettings } from "@/lib/types";

type ThemeKey = "red" | "orange" | "dark";
type MotionKey = "zoom_in" | "zoom_out" | "static";

interface UploadedSlide {
  id: string;
  file: File;
  objectUrl: string;
  name: string;
}

interface VideoScene {
  label: string;
  headline: string;
  subline: string;
}

interface SeoPack {
  title: string;
  description: string;
  hashtags: string[];
  altText: string;
}

const THEMES: Record<
  ThemeKey,
  {
    label: string;
    bgTop: string;
    bgBottom: string;
    badgeBg: string;
    badgeText: string;
    ctaBg: string;
    ctaText: string;
  }
> = {
  red: {
    label: "Pinterest Red",
    bgTop: "#1f0509",
    bgBottom: "#3d0811",
    badgeBg: "#e60023",
    badgeText: "#ffffff",
    ctaBg: "#e60023",
    ctaText: "#ffffff",
  },
  orange: {
    label: "Amazon Deal",
    bgTop: "#131921",
    bgBottom: "#232f3e",
    badgeBg: "#ff9900",
    badgeText: "#111827",
    ctaBg: "#ff9900",
    ctaText: "#111827",
  },
  dark: {
    label: "Luxury Dark",
    bgTop: "#09090b",
    bgBottom: "#18181b",
    badgeBg: "#ffffff",
    badgeText: "#09090b",
    ctaBg: "#ffffff",
    ctaText: "#09090b",
  },
};

const HOOK_PRESETS = [
  "VIRAL AMAZON INDIA FIND 🔥",
  "Don't Scroll Until You See This",
  "Smart Home Upgrade ✨",
  "Budget Desk Setup Must-Have",
];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function renderSlideToCanvas(
  canvas: HTMLCanvasElement,
  slideUrl: string | null,
  opts: {
    sceneLabel?: string;
    hookText: string;
    sublineText: string;
    priceTag: string;
    ctaText: string;
    theme: ThemeKey;
    slideIndex: number;
    totalSlides: number;
  }
) {
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const t = THEMES[opts.theme];

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, t.bgTop);
  grad.addColorStop(1, t.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  let img: HTMLImageElement | null = null;
  if (slideUrl) {
    try {
      img = await loadImage(slideUrl);
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.filter = "blur(28px)";
      const scaleBg = Math.max(W / img.width, H / img.height);
      const bw = img.width * scaleBg;
      const bh = img.height * scaleBg;
      ctx.drawImage(img, (W - bw) / 2, (H - bh) / 2, bw, bh);
      ctx.restore();
    } catch {
      img = null;
    }
  }

  const vig = ctx.createLinearGradient(0, 0, 0, H);
  vig.addColorStop(0, "rgba(0,0,0,0.68)");
  vig.addColorStop(0.28, "rgba(0,0,0,0.18)");
  vig.addColorStop(0.72, "rgba(0,0,0,0.18)");
  vig.addColorStop(1, "rgba(0,0,0,0.82)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  const cardX = 72;
  const cardY = 400;
  const cardW = W - 144;
  const cardH = 1000;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 45;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  if (img) {
    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
    ctx.clip();
    const scale = Math.max(cardW / img.width, cardH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, cardX + (cardW - dw) / 2, cardY + (cardH - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    ctx.fillStyle = "#f4f4f5";
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
    ctx.fill();
    ctx.fillStyle = "#71717a";
    ctx.font = "600 42px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Upload Product Photos", W / 2, cardY + cardH / 2);
  }

  // Optional Scene Label Pill (top-left of card)
  if (opts.sceneLabel?.trim()) {
    ctx.font = "700 30px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    const labelW = ctx.measureText(opts.sceneLabel.toUpperCase()).width + 52;
    ctx.save();
    drawRoundedRect(ctx, cardX + 28, cardY + 28, labelW, 64, 32);
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      opts.sceneLabel.toUpperCase(),
      cardX + 28 + labelW / 2,
      cardY + 60
    );
  }

  // Price Badge (top-right of card)
  if (opts.priceTag.trim()) {
    ctx.font = "800 42px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    const textW = ctx.measureText(opts.priceTag.trim()).width;
    const pillW = Math.min(textW + 68, cardW - 60);
    const pillH = 86;
    const px = cardX + cardW - pillW - 28;
    const py = cardY + 28;
    ctx.save();
    drawRoundedRect(ctx, px, py, pillW, pillH, 43);
    ctx.fillStyle = t.badgeBg;
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = t.badgeText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(opts.priceTag.trim(), px + pillW / 2, py + pillH / 2 + 2);
  }

  // Slide progress pills
  if (opts.totalSlides > 1) {
    const gap = 14;
    const totalW = W - 160;
    const segW = (totalW - gap * (opts.totalSlides - 1)) / opts.totalSlides;
    for (let i = 0; i < opts.totalSlides; i++) {
      ctx.fillStyle = i === opts.slideIndex ? "#ffffff" : "rgba(255,255,255,0.32)";
      drawRoundedRect(ctx, 80 + i * (segW + gap), 72, segW, 10, 5);
      ctx.fill();
    }
  }

  // Headline (per-scene or global hook)
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = "900 66px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
  ctx.fillStyle = "#ffffff";
  const hookLines = wrapText(
    ctx,
    opts.hookText || "VIRAL AMAZON INDIA FIND 🔥",
    W - 120
  ).slice(0, 2);
  let hy = 152;
  for (const line of hookLines) {
    ctx.fillText(line, W / 2, hy);
    hy += 82;
  }

  // Subline below card
  ctx.textBaseline = "top";
  ctx.font = "800 50px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
  ctx.fillStyle = "#ffffff";
  const prodLines = wrapText(
    ctx,
    opts.sublineText || "Your Product Name Here",
    W - 130
  ).slice(0, 2);
  let pyText = 1458;
  for (const line of prodLines) {
    ctx.fillText(line, W / 2, pyText);
    pyText += 64;
  }

  // CTA Button
  const cta = (opts.ctaText || "Tap Link to Shop on Amazon.in").trim();
  ctx.font = "800 40px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
  const ctaW = Math.min(Math.max(ctx.measureText(cta).width + 96, 560), W - 120);
  const ctaH = 104;
  const ctaX = (W - ctaW) / 2;
  const ctaY = 1665;

  ctx.save();
  drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, 52);
  ctx.fillStyle = t.ctaBg;
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 24;
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = t.ctaText;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(cta, W / 2, ctaY + ctaH / 2 + 2);

  // Affiliate disclosure footer
  ctx.font = "500 26px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.textBaseline = "top";
  ctx.fillText("#ad #affiliate • Prices & availability on Amazon.in", W / 2, 1805);
}

export default function VideoCreatorPage() {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [boards, setBoards] = useState<PinterestBoard[]>([]);
  const [boardId, setBoardId] = useState("");
  const [boardName, setBoardName] = useState("");

  // Inputs (IG Reel ref + Amazon link + slides)
  const [instagramUrl, setInstagramUrl] = useState("");
  const [instagramCaption, setInstagramCaption] = useState("");
  const [amazonRawUrl, setAmazonRawUrl] = useState("");
  const [amazonAffiliateUrl, setAmazonAffiliateUrl] = useState("");
  const [amazonAsin, setAmazonAsin] = useState<string | null>(null);

  const [slides, setSlides] = useState<UploadedSlide[]>([]);
  const [scenes, setScenes] = useState<VideoScene[]>([]);
  const [seoPack, setSeoPack] = useState<SeoPack | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const [hookText, setHookText] = useState(HOOK_PRESETS[0]);
  const [productName, setProductName] = useState("");
  const [priceTag, setPriceTag] = useState("Under ₹999");
  const [ctaText, setCtaText] = useState("Tap Link to Shop on Amazon.in");
  const [theme, setTheme] = useState<ThemeKey>("orange");
  const [motion, setMotion] = useState<MotionKey>("zoom_in");
  const [durationPerSlide, setDurationPerSlide] = useState(2.5);

  const [scripting, setScripting] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [pipelineNote, setPipelineNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [publishMsg, setPublishMsg] = useState("");

  const [generated, setGenerated] = useState<{
    url: string;
    coverImageUrl?: string;
    filename: string;
    durationSeconds: number;
    resolution: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s: PublicSettings) => {
        setSettings(s);
        setBoardId(s.defaultBoardId);
        setBoardName(s.defaultBoardName);
      })
      .catch(() => null);

    fetch("/api/pinterest/boards")
      .then((r) => r.json())
      .then((d: { boards: PinterestBoard[] }) => {
        setBoards(d.boards || []);
        if (d.boards?.length && !boardId) {
          setBoardId(d.boards[0].id);
          setBoardName(d.boards[0].name);
        }
      })
      .catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const currentSlide = slides[activeIndex] || null;
    const currentScene = scenes[activeIndex] || null;
    renderSlideToCanvas(canvas, currentSlide?.objectUrl || null, {
      sceneLabel: currentScene?.label,
      hookText: currentScene?.headline || hookText,
      sublineText: currentScene?.subline || productName,
      priceTag,
      ctaText,
      theme,
      slideIndex: activeIndex,
      totalSlides: Math.max(slides.length, 1),
    });
  }, [slides, scenes, activeIndex, hookText, productName, priceTag, ctaText, theme]);

  function handleAddFiles(files: FileList | null) {
    if (!files) return;
    const next: UploadedSlide[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      if (slides.length + next.length >= 6) break;
      next.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        file,
        objectUrl: URL.createObjectURL(file),
        name: file.name,
      });
    }
    if (next.length > 0) {
      setSlides((prev) => [...prev, ...next]);
      setGenerated(null);
    }
  }

  function removeSlide(id: string) {
    setSlides((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.objectUrl);
      const filtered = prev.filter((s) => s.id !== id);
      setScenes((sc) => sc.filter((_, i) => i !== idx));
      setActiveIndex((cur) => Math.max(0, Math.min(cur, filtered.length - 1)));
      return filtered;
    });
  }

  function moveSlide(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= slides.length) return;
    setSlides((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, item);
      return copy;
    });
    setScenes((prev) => {
      if (prev.length !== slides.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, item);
      return copy;
    });
    setActiveIndex(nextIndex);
  }

  function updateScene(index: number, patch: Partial<VideoScene>) {
    setScenes((prev) => {
      const copy = [...prev];
      if (!copy[index]) return prev;
      copy[index] = { ...copy[index], ...patch };
      return copy;
    });
  }

  async function tagAmazonLinkIfPresent(): Promise<{
    affiliateUrl: string;
    asin: string | null;
  }> {
    if (!amazonRawUrl.trim() && !productName.trim()) {
      return { affiliateUrl: amazonAffiliateUrl, asin: amazonAsin };
    }
    const res = await fetch("/api/amazon/tag", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rawUrl: amazonRawUrl.trim(),
        keyword: productName.trim(),
      }),
    });
    const data = await res.json();
    const url = data.affiliateUrl || amazonRawUrl.trim();
    const asin = data.asin || null;
    setAmazonAffiliateUrl(url);
    setAmazonAsin(asin);
    return { affiliateUrl: url, asin };
  }

  async function handleGenerateScript(): Promise<{
    scenes: VideoScene[];
    hookText: string;
    priceTag: string;
    ctaText: string;
    seo: SeoPack;
  } | null> {
    if (!productName.trim()) {
      setErrorMsg("Enter a product name first so AI can write the video script.");
      return null;
    }
    setScripting(true);
    setErrorMsg("");
    setPipelineNote("");

    try {
      await tagAmazonLinkIfPresent();
      const res = await fetch("/api/ai/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: productName.trim(),
          instagramUrl: instagramUrl.trim(),
          caption: instagramCaption.trim(),
          priceHint: priceTag.trim(),
          slideCount: Math.max(slides.length, 3),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to generate script.");
        return null;
      }
      setHookText(data.hookText || hookText);
      setPriceTag(data.priceTag || priceTag);
      setCtaText(data.ctaText || ctaText);
      setScenes(data.scenes || []);
      setSeoPack(data.seo || null);
      setPipelineNote(data.note || "Script & SEO pack generated!");
      return {
        scenes: data.scenes || [],
        hookText: data.hookText || hookText,
        priceTag: data.priceTag || priceTag,
        ctaText: data.ctaText || ctaText,
        seo: data.seo,
      };
    } catch {
      setErrorMsg("Could not reach AI script generator.");
      return null;
    } finally {
      setScripting(false);
    }
  }

  async function handleGenerateVideo(override?: {
    scenes: VideoScene[];
    hookText: string;
    priceTag: string;
    ctaText: string;
  }) {
    if (slides.length === 0) {
      setErrorMsg("Upload at least 1 product image first.");
      return null;
    }
    setRendering(true);
    setErrorMsg("");
    setGenerated(null);

    try {
      const activeScenes = override?.scenes ?? scenes;
      const activeHook = override?.hookText ?? hookText;
      const activePrice = override?.priceTag ?? priceTag;
      const activeCta = override?.ctaText ?? ctaText;

      const form = new FormData();
      form.append("durationPerSlide", String(durationPerSlide));
      form.append("motion", motion);

      const offscreen = document.createElement("canvas");
      for (let i = 0; i < slides.length; i++) {
        const sc = activeScenes[i] || null;
        await renderSlideToCanvas(offscreen, slides[i].objectUrl, {
          sceneLabel: sc?.label,
          hookText: sc?.headline || activeHook,
          sublineText: sc?.subline || productName,
          priceTag: activePrice,
          ctaText: activeCta,
          theme,
          slideIndex: i,
          totalSlides: slides.length,
        });
        const blob = await new Promise<Blob>((resolve, reject) => {
          offscreen.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("Canvas export failed"))),
            "image/png"
          );
        });
        form.append("slides", blob, `slide_${i}.png`);
      }

      const res = await fetch("/api/video/generate", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Video rendering failed.");
        return null;
      }
      setGenerated(data);
      return data as {
        url: string;
        coverImageUrl?: string;
        filename: string;
        durationSeconds: number;
        resolution: string;
      };
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate video.");
      return null;
    } finally {
      setRendering(false);
    }
  }

  async function handlePublishVideoPin(videoOverride?: {
    url: string;
    coverImageUrl?: string;
  }) {
    const targetVideo = videoOverride ?? generated;
    if (!targetVideo?.url) {
      setErrorMsg("Generate the 9:16 MP4 video first.");
      return;
    }
    setPublishing(true);
    setErrorMsg("");
    setPublishMsg("");

    try {
      const tagged = await tagAmazonLinkIfPresent();
      const seo = seoPack || {
        title: `${productName || "Viral Amazon.in Find"} | Must-Have Deal`,
        description: `Check out ${productName || "this viral find"} on Amazon.in! Tap the link for latest price, reviews, and availability.`,
        hashtags: ["#amazonfinds", "#amazonindia", "#viralproducts"],
        altText: `Video of ${productName || "Amazon.in product"}`,
      };

      const res = await fetch("/api/pinterest/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: productName.trim() || seo.title,
          keyword: productName.trim(),
          instagramUrl: instagramUrl.trim(),
          instagramCaption: instagramCaption.trim(),
          amazonRawUrl: amazonRawUrl.trim(),
          amazonAsin: tagged.asin,
          amazonAffiliateUrl: tagged.affiliateUrl,
          title: seo.title,
          description: seo.description,
          hashtags: seo.hashtags,
          altText: seo.altText,
          includeDisclosure: true,
          boardId,
          boardName,
          mediaKind: "video",
          mediaUrl: targetVideo.url,
          coverImageUrl: targetVideo.coverImageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Publishing failed.");
        return;
      }
      if (data?.result?.status === "failed") {
        setErrorMsg(data.result.message || "Pinterest publishing failed.");
      } else {
        setPublishMsg(data?.result?.message || "Video Pin published!");
      }
    } catch {
      setErrorMsg("Failed to publish video Pin.");
    } finally {
      setPublishing(false);
    }
  }

  async function handleOneClickPipeline() {
    if (!productName.trim()) {
      setErrorMsg("Enter a Product Name first.");
      return;
    }
    if (slides.length === 0) {
      setErrorMsg("Upload at least 1 product image first.");
      return;
    }
    const blueprint = await handleGenerateScript();
    if (!blueprint) return;
    const video = await handleGenerateVideo(blueprint);
    if (!video) return;
    await handlePublishVideoPin(video);
  }

  const studioQuery = generated
    ? new URLSearchParams({
        mediaUrl: generated.url,
        mediaKind: "video",
        ...(generated.coverImageUrl ? { coverImageUrl: generated.coverImageUrl } : {}),
        ...(productName ? { productName } : {}),
        ...(amazonAffiliateUrl ? { amazonUrl: amazonAffiliateUrl } : {}),
        ...(instagramUrl ? { instagramUrl } : {}),
        ...(instagramCaption ? { instagramCaption } : {}),
        ...(seoPack?.title ? { title: seoPack.title } : {}),
        ...(seoPack?.description ? { description: seoPack.description } : {}),
        ...(seoPack?.hashtags?.length
          ? { hashtags: seoPack.hashtags.join(" ") }
          : {}),
        ...(seoPack?.altText ? { altText: seoPack.altText } : {}),
      }).toString()
    : "";

  const isBusy = scripting || rendering || publishing;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <span className="studio-eyebrow">
            <Film className="h-3 w-3" />
            100% Free AI + FFmpeg Pipeline
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950">
            9:16 Auto Video Creator
          </h1>
          <p className="text-sm text-zinc-500">
            Paste an IG Reel reference + Amazon.in link + photos → AI writes
            multi-scene script & SEO → renders watermark-free MP4 → posts to
            Pinterest.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOneClickPipeline}
          disabled={isBusy}
          className="studio-btn-primary px-5 py-2.5 text-sm"
        >
          {isBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Wand2 className="h-4 w-4" />
          )}
          {scripting
            ? "Writing Script..."
            : rendering
              ? "Rendering MP4..."
              : publishing
                ? "Posting to Pinterest..."
                : "One-Click: Build & Post"}
        </button>
      </header>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {errorMsg}
        </div>
      )}

      {pipelineNote && (
        <div className="flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-xs font-medium text-violet-900">
          <Sparkles className="h-4 w-4 shrink-0 text-violet-600" />
          <span>{pipelineNote}</span>
        </div>
      )}

      {publishMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{publishMsg}</span>
        </div>
      )}

      {generated && (
        <div className="flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <p className="text-sm font-bold text-emerald-900">
                Watermark-free video ready! ({generated.resolution} •{" "}
                {generated.durationSeconds}s MP4)
              </p>
              <p className="text-xs text-emerald-800">
                Saved to <code>{generated.url}</code>
                {generated.coverImageUrl && " + auto cover JPG"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={generated.url}
              download={generated.filename}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-300 hover:bg-emerald-100"
            >
              <Download className="h-3.5 w-3.5" />
              Download MP4
            </a>
            <button
              type="button"
              onClick={() => handlePublishVideoPin()}
              disabled={publishing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {publishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              {settings?.dryRunMode || !settings?.hasPinterestToken
                ? "Simulate Post Video"
                : "Post Video Pin"}
            </button>
            <Link
              href={`/?${studioQuery}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Edit in Pin Studio
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-5 lg:col-span-7">
          {/* Step 1: IG Ref + Amazon Link */}
          <section className="studio-card space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
                <Instagram className="h-4 w-4 text-pink-600" />
                1. Reference IG Reel & Amazon.in Link
              </h2>
              <button
                type="button"
                onClick={handleGenerateScript}
                disabled={scripting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
              >
                {scripting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="h-3.5 w-3.5" />
                )}
                Auto-Write Script & SEO
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Product Name *
                </label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. 360° Rotating Spice Rack"
                  className="studio-input px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Price / Deal Badge
                </label>
                <input
                  type="text"
                  value={priceTag}
                  onChange={(e) => setPriceTag(e.target.value)}
                  placeholder="e.g. Under ₹499"
                  className="studio-input px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Instagram Reel URL (reference)
                </label>
                <input
                  type="url"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="https://www.instagram.com/reel/..."
                  className="studio-input px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs font-medium text-zinc-600">
                  <Link2 className="h-3 w-3 text-orange-600" />
                  Amazon.in Product / Affiliate Link
                </label>
                <input
                  type="url"
                  value={amazonRawUrl}
                  onChange={(e) => setAmazonRawUrl(e.target.value)}
                  placeholder="amazon.in/dp/... or amzn.to/..."
                  className="studio-input px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Reference Caption / Hook Notes (optional)
              </label>
              <textarea
                rows={2}
                value={instagramCaption}
                onChange={(e) => setInstagramCaption(e.target.value)}
                placeholder="Briefly describe what made the Reel catchy (e.g. saves kitchen space, spins smoothly, fits 18 jars)..."
                className="studio-input px-3.5 py-2 text-sm"
              />
            </div>

            {amazonAffiliateUrl && (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800 break-all">
                Tagged Link: {amazonAffiliateUrl}
              </p>
            )}
          </section>

          {/* Step 2: Product Images */}
          <section className="studio-card p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900">
                2. Product Images ({slides.length}/6)
              </h2>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800">
                <Upload className="h-3.5 w-3.5" />
                Add Images
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleAddFiles(e.target.files)}
                />
              </label>
            </div>

            {slides.length === 0 ? (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50 px-6 py-10 text-center hover:bg-zinc-100">
                <Upload className="mb-2 h-7 w-7 text-zinc-400" />
                <p className="text-xs font-semibold text-zinc-700">
                  Click to upload 1–6 product photos
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  JPG, PNG, or WebP — each image becomes an animated scene
                </p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleAddFiles(e.target.files)}
                />
              </label>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {slides.map((s, idx) => (
                  <div
                    key={s.id}
                    onClick={() => setActiveIndex(idx)}
                    className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 transition ${
                      idx === activeIndex
                        ? "border-[var(--accent)]"
                        : "border-transparent ring-1 ring-[var(--border)]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.objectUrl}
                      alt={s.name}
                      className="h-28 w-full object-cover"
                    />
                    <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {scenes[idx]?.label || `#${idx + 1}`}
                    </span>
                    <div className="flex items-center justify-between bg-white px-2 py-1">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveSlide(idx, -1);
                          }}
                          disabled={idx === 0}
                          className="rounded p-0.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveSlide(idx, 1);
                          }}
                          disabled={idx === slides.length - 1}
                          className="rounded p-0.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSlide(s.id);
                        }}
                        className="rounded p-0.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Per-scene editable AI script */}
            {scenes.length > 0 && (
              <div className="mt-4 space-y-2.5 border-t border-[var(--border)] pt-4">
                <p className="text-xs font-bold text-zinc-700">
                  AI Video Scenes (click to edit per slide):
                </p>
                {scenes.slice(0, Math.max(slides.length, scenes.length)).map((sc, idx) => (
                  <div
                    key={idx}
                    onClick={() => idx < slides.length && setActiveIndex(idx)}
                    className={`grid grid-cols-1 gap-2 rounded-xl border p-2.5 sm:grid-cols-12 ${
                      idx === activeIndex
                        ? "border-violet-300 bg-violet-50/50"
                        : "border-[var(--border)] bg-zinc-50/50"
                    }`}
                  >
                    <span className="flex items-center text-[11px] font-bold uppercase text-violet-700 sm:col-span-2">
                      #{idx + 1} {sc.label}
                    </span>
                    <input
                      type="text"
                      value={sc.headline}
                      onChange={(e) => updateScene(idx, { headline: e.target.value })}
                      className="studio-input px-2.5 py-1.5 text-xs sm:col-span-5"
                      placeholder="Scene headline"
                    />
                    <input
                      type="text"
                      value={sc.subline}
                      onChange={(e) => updateScene(idx, { subline: e.target.value })}
                      className="studio-input px-2.5 py-1.5 text-xs sm:col-span-5"
                      placeholder="Supporting text"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Step 3: Style, Motion & Target Board */}
          <section className="studio-card space-y-4 p-5 sm:p-6">
            <h2 className="text-sm font-bold text-zinc-900">
              3. Hook Override, Motion & Target Board
            </h2>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Global Hook Headline (used if no AI scene text)
              </label>
              <input
                type="text"
                value={hookText}
                onChange={(e) => setHookText(e.target.value)}
                className="studio-input px-3.5 py-2.5 text-sm"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {HOOK_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setHookText(preset)}
                    className="rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-200"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Bottom Call-to-Action Button
                </label>
                <input
                  type="text"
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  className="studio-input px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Pinterest Board
                </label>
                <select
                  value={boardId}
                  onChange={(e) => {
                    const selected = boards.find((b) => b.id === e.target.value);
                    setBoardId(e.target.value);
                    setBoardName(selected?.name || "");
                  }}
                  className="studio-input px-3 py-2.5 text-sm"
                >
                  {boards.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.isDemo ? "(Demo)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Color Theme
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as ThemeKey)}
                  className="studio-input px-3 py-2 text-sm"
                >
                  {(Object.keys(THEMES) as ThemeKey[]).map((key) => (
                    <option key={key} value={key}>
                      {THEMES[key].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Camera Motion
                </label>
                <select
                  value={motion}
                  onChange={(e) => setMotion(e.target.value as MotionKey)}
                  className="studio-input px-3 py-2 text-sm"
                >
                  <option value="zoom_in">Smooth Zoom In</option>
                  <option value="zoom_out">Smooth Zoom Out</option>
                  <option value="static">Clean Static</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Seconds / Slide
                </label>
                <select
                  value={durationPerSlide}
                  onChange={(e) => setDurationPerSlide(Number(e.target.value))}
                  className="studio-input px-3 py-2 text-sm"
                >
                  <option value={2}>2.0s (fast)</option>
                  <option value={2.5}>2.5s (balanced)</option>
                  <option value={3}>3.0s (smooth)</option>
                  <option value={4}>4.0s (relaxed)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleGenerateVideo()}
                disabled={rendering || slides.length === 0}
                className="studio-btn-secondary px-4 py-2 text-xs"
              >
                {rendering ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Film className="h-3.5 w-3.5" />
                )}
                Render MP4 Only
              </button>
            </div>
          </section>
        </div>

        {/* Preview */}
        <div className="lg:col-span-5">
          <div className="space-y-4 lg:sticky lg:top-6">
            <div className="pin-preview-shell overflow-hidden p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  {generated ? "Rendered MP4 Video" : "Live 9:16 Slide Preview"}
                </span>
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600">
                  1080 × 1920
                </span>
              </div>

              {generated ? (
                <video
                  src={generated.url}
                  controls
                  autoPlay
                  loop
                  className="mx-auto aspect-[9/16] max-h-[540px] w-auto max-w-full rounded-2xl bg-black object-contain"
                />
              ) : (
                <canvas
                  ref={previewCanvasRef}
                  className="mx-auto aspect-[9/16] max-h-[540px] w-auto max-w-full rounded-2xl bg-zinc-900"
                />
              )}

              {!generated && slides.length > 1 && (
                <div className="mt-3 flex items-center justify-center gap-2">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`h-2.5 rounded-full transition ${
                        idx === activeIndex
                          ? "w-7 bg-[var(--accent)]"
                          : "w-2.5 bg-zinc-300"
                      }`}
                      aria-label={`Preview slide ${idx + 1}`}
                    />
                  ))}
                </div>
              )}

              {seoPack && (
                <div className="mt-4 space-y-1.5 rounded-2xl border border-[var(--border)] bg-zinc-50 p-3 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-violet-700">
                    Generated Pinterest SEO Copy
                  </p>
                  <p className="font-bold text-zinc-900">{seoPack.title}</p>
                  <p className="line-clamp-3 text-zinc-600">{seoPack.description}</p>
                  <p className="text-[11px] font-medium text-sky-700">
                    {seoPack.hashtags.join(" ")}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
