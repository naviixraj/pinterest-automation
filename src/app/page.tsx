"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Instagram,
  Link2,
  Loader2,
  Save,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Upload,
} from "lucide-react";
import { PinPreviewCard } from "@/components/PinPreviewCard";
import type { MediaKind, PinterestBoard, PublicSettings } from "@/lib/types";

interface SearchLink {
  keyword: string;
  amazonUrl: string;
}

export default function PinStudioPage() {
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [boards, setBoards] = useState<PinterestBoard[]>([]);
  const [boardsNote, setBoardsNote] = useState("");

  // Step 1: Source
  const [instagramUrl, setInstagramUrl] = useState("");
  const [keyword, setKeyword] = useState("");
  const [instagramCaption, setInstagramCaption] = useState("");
  const [productName, setProductName] = useState("");
  const [searchLinks, setSearchLinks] = useState<SearchLink[]>([]);
  const [extractMessage, setExtractMessage] = useState("");
  const [extracting, setExtracting] = useState(false);

  // Media
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaKind, setMediaKind] = useState<MediaKind>("none");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  // Step 2: Amazon
  const [amazonRawUrl, setAmazonRawUrl] = useState("");
  const [amazonAffiliateUrl, setAmazonAffiliateUrl] = useState("");
  const [amazonAsin, setAmazonAsin] = useState<string | null>(null);
  const [amazonNote, setAmazonNote] = useState("");
  const [tagging, setTagging] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Step 3: Copy
  const [tone, setTone] = useState("engaging");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [hashtagsText, setHashtagsText] = useState("");
  const [altText, setAltText] = useState("");
  const [includeDisclosure, setIncludeDisclosure] = useState(true);
  const [aiNote, setAiNote] = useState("");
  const [generating, setGenerating] = useState(false);

  // Step 4: Publish
  const [boardId, setBoardId] = useState("");
  const [boardName, setBoardName] = useState("");
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qMediaUrl = params.get("mediaUrl");
    const qMediaKind = params.get("mediaKind");
    const qCoverUrl = params.get("coverImageUrl");
    const qProductName = params.get("productName");
    const qAmazonUrl = params.get("amazonUrl");
    const qTitle = params.get("title");
    const qDesc = params.get("description");
    const qTags = params.get("hashtags");
    const qAlt = params.get("altText");
    const qIgUrl = params.get("instagramUrl");
    const qIgCaption = params.get("instagramCaption");
    if (qMediaUrl) {
      setMediaUrl(qMediaUrl);
      setMediaKind(qMediaKind === "video" ? "video" : "image");
    }
    if (qCoverUrl) setCoverImageUrl(qCoverUrl);
    if (qProductName) {
      setProductName(qProductName);
      setKeyword(qProductName);
    }
    if (qAmazonUrl) {
      setAmazonRawUrl(qAmazonUrl);
      setAmazonAffiliateUrl(qAmazonUrl);
    }
    if (qTitle) setTitle(qTitle);
    if (qDesc) setDescription(qDesc);
    if (qTags) setHashtagsText(qTags);
    if (qAlt) setAltText(qAlt);
    if (qIgUrl) setInstagramUrl(qIgUrl);
    if (qIgCaption) setInstagramCaption(qIgCaption);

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
      .then((d: { boards: PinterestBoard[]; note: string }) => {
        setBoards(d.boards || []);
        setBoardsNote(d.note || "");
        if (d.boards?.length && !boardId) {
          setBoardId(d.boards[0].id);
          setBoardName(d.boards[0].name);
        }
      })
      .catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hashtags = hashtagsText
    .split(/[\s,]+/)
    .map((h) => h.trim())
    .filter(Boolean)
    .map((h) => (h.startsWith("#") ? h : `#${h}`));

  function showToast(type: "success" | "error" | "info", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }

  async function handleExtract() {
    if (!instagramUrl.trim() && !keyword.trim()) {
      showToast("error", "Paste an Instagram Reel URL or type a product keyword first.");
      return;
    }
    setExtracting(true);
    setExtractMessage("");
    try {
      const res = await fetch("/api/instagram/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instagramUrl,
          keyword,
          caption: instagramCaption,
        }),
      });
      const data = await res.json();
      if (data.caption && !instagramCaption) setInstagramCaption(data.caption);
      if (data.suggestedTitle && !productName) setProductName(data.suggestedTitle);
      if (!productName && keyword.trim()) setProductName(keyword.trim());
      if (data.thumbnailUrl && !mediaUrl) {
        setMediaUrl(data.thumbnailUrl);
        setMediaKind("image");
      }
      setSearchLinks(data.searchLinks || []);
      setExtractMessage(data.message || "Ready to find products on Amazon.in.");
    } catch {
      showToast("error", "Failed to analyze Instagram URL.");
    } finally {
      setExtracting(false);
    }
  }

  async function handleTagAmazon(overrideRaw?: string, overrideKw?: string) {
    setTagging(true);
    try {
      const res = await fetch("/api/amazon/tag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawUrl: overrideRaw ?? amazonRawUrl,
          keyword: overrideKw ?? (productName || keyword),
        }),
      });
      const data = await res.json();
      setAmazonAffiliateUrl(data.affiliateUrl || "");
      setAmazonAsin(data.asin || null);
      setAmazonNote(data.note || "");
    } catch {
      showToast("error", "Could not generate Amazon affiliate link.");
    } finally {
      setTagging(false);
    }
  }

  async function handleUploadFile(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Upload failed.");
        return;
      }
      setMediaUrl(data.url);
      setMediaKind(data.kind);
      showToast("success", `Attached ${file.name}.`);
    } catch {
      showToast("error", "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleGenerateCopy() {
    const name = productName.trim() || keyword.trim();
    if (!name) {
      showToast("error", "Enter a product name or keyword first.");
      return;
    }
    setGenerating(true);
    setAiNote("");
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: name,
          keyword,
          caption: instagramCaption,
          tone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Could not generate copy.");
        return;
      }
      setTitle(data.title || "");
      setDescription(data.description || "");
      setHashtagsText((data.hashtags || []).join(" "));
      setAltText(data.altText || "");
      setAiNote(data.note || "");
    } catch {
      showToast("error", "Failed to generate Pinterest copy.");
    } finally {
      setGenerating(false);
    }
  }

  function buildDraftPayload() {
    return {
      productName: productName.trim() || keyword.trim() || title.trim(),
      keyword: keyword.trim(),
      instagramUrl: instagramUrl.trim(),
      instagramCaption: instagramCaption.trim(),
      amazonRawUrl: amazonRawUrl.trim(),
      amazonAsin,
      amazonAffiliateUrl: amazonAffiliateUrl.trim(),
      title: title.trim(),
      description: description.trim(),
      hashtags,
      altText: altText.trim(),
      includeDisclosure,
      boardId,
      boardName,
      mediaKind,
      mediaUrl: mediaUrl.trim(),
      coverImageUrl: coverImageUrl.trim() || undefined,
    };
  }

  async function handleSaveDraft() {
    setSaving(true);
    try {
      const res = await fetch("/api/pins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildDraftPayload()),
      });
      if (!res.ok) {
        showToast("error", "Failed to save draft.");
        return;
      }
      showToast("success", "Saved to Pins & Queue as a draft.");
    } catch {
      showToast("error", "Failed to save draft.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    if (!title.trim()) {
      showToast("error", "Generate or type a Pin title first.");
      return;
    }
    if (!amazonAffiliateUrl.trim()) {
      showToast("error", "Generate your Amazon.in affiliate link first.");
      return;
    }
    setPublishing(true);
    try {
      const res = await fetch("/api/pinterest/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildDraftPayload()),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Publish failed.");
        return;
      }
      const status = data?.result?.status;
      const msg = data?.result?.message || "Done!";
      showToast(status === "failed" ? "error" : "success", msg);
    } catch {
      showToast("error", "Publish request failed.");
    } finally {
      setPublishing(false);
    }
  }

  function handleCopyAffiliate() {
    if (!amazonAffiliateUrl) return;
    navigator.clipboard.writeText(amazonAffiliateUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  const disclosure =
    settings?.defaultDisclosure ||
    "As an Amazon Associate I earn from qualifying purchases. #ad #affiliate";

  const stepDone = [
    Boolean(mediaUrl || keyword.trim() || productName.trim()),
    Boolean(amazonAffiliateUrl.trim()),
    Boolean(title.trim() && description.trim()),
    Boolean(boardId),
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <span className="studio-eyebrow">
            <Sparkles className="h-3 w-3" />
            Affiliate Workflow
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950">
            Pin Studio
          </h1>
          <p className="text-sm text-zinc-500">
            Turn a product keyword or Reel inspiration into a ready-to-post
            Amazon.in affiliate Pin.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={saving}
            className="studio-btn-secondary px-4 py-2.5 text-sm"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Draft
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={publishing}
            className="studio-btn-primary px-5 py-2.5 text-sm"
          >
            {publishing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {settings?.dryRunMode || !settings?.hasPinterestToken
              ? "Simulate Publish"
              : "Publish Pin"}
          </button>
        </div>
      </header>

      {/* Progress Stepper */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {["Source & Media", "Amazon.in Link", "AI SEO Copy", "Board & Post"].map(
          (label, idx) => (
            <div
              key={label}
              className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                stepDone[idx]
                  ? "border-emerald-200 bg-emerald-50/80 text-emerald-800"
                  : "border-[var(--border)] bg-white/75 text-zinc-500"
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                  stepDone[idx]
                    ? "bg-emerald-600 text-white"
                    : "bg-zinc-200 text-zinc-600"
                }`}
              >
                {stepDone[idx] ? "✓" : idx + 1}
              </span>
              <span className="truncate">{label}</span>
            </div>
          )
        )}
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : toast.type === "error"
                ? "border-red-200 bg-red-50 text-red-800"
                : "border-sky-200 bg-sky-50 text-sky-800"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 4-step workflow */}
        <div className="space-y-5 lg:col-span-7">
          {/* Step 1 */}
          <section className="studio-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 text-xs font-bold text-white">
                1
              </span>
              <Instagram className="h-4 w-4 text-pink-600" />
              <h2 className="text-sm font-bold text-zinc-900">
                Source Video / Product Keyword
              </h2>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Instagram Reel or Post URL (optional)
                </label>
                <input
                  type="url"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="https://www.instagram.com/reel/EXAMPLE/"
                  className="studio-input px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Product Keyword
                  </label>
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="e.g. rotating spice rack organizer"
                    className="studio-input px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Product Display Name
                  </label>
                  <input
                    type="text"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="e.g. 360° Rotating Spice Rack"
                    className="studio-input px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Caption / Notes (helps AI write better Pin copy)
                </label>
                <textarea
                  rows={2}
                  value={instagramCaption}
                  onChange={(e) => setInstagramCaption(e.target.value)}
                  placeholder="Paste key features or IG caption notes..."
                  className="studio-input px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExtract}
                  disabled={extracting}
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
                >
                  {extracting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                  Find Related Products on Amazon.in
                </button>
              </div>

              {extractMessage && (
                <p className="rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
                  {extractMessage}
                </p>
              )}

              {searchLinks.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold text-zinc-600">
                    Quick Amazon.in Product Searches:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {searchLinks.map((item) => (
                      <a
                        key={item.keyword}
                        href={item.amazonUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-800 transition hover:bg-orange-100"
                      >
                        <ShoppingBag className="h-3 w-3" />
                        {item.keyword}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Media Upload */}
              <div className="mt-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-3.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-zinc-800 shadow-xs ring-1 ring-zinc-200 transition hover:bg-zinc-50">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Upload Image / Video
                    <input
                      type="file"
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadFile(file);
                      }}
                    />
                  </label>
                  <input
                    type="url"
                    value={mediaUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaUrl(val);
                      if (!val) setMediaKind("none");
                      else if (/\.(mp4|mov|webm)(\?|$)/i.test(val))
                        setMediaKind("video");
                      else setMediaKind("image");
                    }}
                    placeholder="...or paste a public image / video URL"
                    className="flex-1 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs outline-none focus:border-zinc-900"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Step 2 */}
          <section className="studio-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 text-xs font-bold text-white">
                2
              </span>
              <Link2 className="h-4 w-4 text-orange-600" />
              <h2 className="text-sm font-bold text-zinc-900">
                Amazon.in Affiliate Link
              </h2>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="url"
                  value={amazonRawUrl}
                  onChange={(e) => setAmazonRawUrl(e.target.value)}
                  placeholder="Paste amazon.in/dp/... or amzn.to/... link"
                  className="flex-1 rounded-xl border border-[var(--border)] bg-zinc-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-zinc-900 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => handleTagAmazon()}
                  disabled={tagging}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-orange-700 disabled:opacity-60"
                >
                  {tagging ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ShoppingBag className="h-3.5 w-3.5" />
                  )}
                  Generate Tag Link
                </button>
              </div>

              {amazonAffiliateUrl && (
                <div className="space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
                      Tagged Affiliate Link{" "}
                      {amazonAsin ? `• ASIN ${amazonAsin}` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyAffiliate}
                      className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedLink ? "Copied!" : "Copy"}
                    </button>
                  </div>
                  <p className="break-all text-xs font-mono text-emerald-950">
                    {amazonAffiliateUrl}
                  </p>
                  {amazonNote && (
                    <p className="text-[11px] text-emerald-800">{amazonNote}</p>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Step 3 */}
          <section className="studio-card p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 text-xs font-bold text-white">
                  3
                </span>
                <Sparkles className="h-4 w-4 text-violet-600" />
                <h2 className="text-sm font-bold text-zinc-900">
                  Pinterest SEO Copy (Gemini AI)
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="rounded-lg border border-[var(--border)] bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-700 outline-none"
                >
                  <option value="engaging">Engaging</option>
                  <option value="minimal">Minimal & Aesthetic</option>
                  <option value="urgent">Trending / Deal</option>
                </select>
                <button
                  type="button"
                  onClick={handleGenerateCopy}
                  disabled={generating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
                >
                  {generating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Generate with AI
                </button>
              </div>
            </div>

            {aiNote && (
              <p className="mb-3 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-900">
                {aiNote}
              </p>
            )}

            <div className="space-y-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-zinc-600">
                  <label className="font-medium">Pin Title</label>
                  <span>{title.length}/100</span>
                </div>
                <input
                  type="text"
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="SEO-friendly Pinterest Pin title..."
                  className="studio-input px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-zinc-600">
                  <label className="font-medium">Description</label>
                  <span>{description.length}/420</span>
                </div>
                <textarea
                  rows={4}
                  maxLength={420}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Helpful product description with keywords and CTA..."
                  className="studio-input px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Hashtags
                  </label>
                  <input
                    type="text"
                    value={hashtagsText}
                    onChange={(e) => setHashtagsText(e.target.value)}
                    placeholder="#amazonfinds #amazonindia"
                    className="studio-input px-3.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Alt Text (Accessibility & SEO)
                  </label>
                  <input
                    type="text"
                    value={altText}
                    onChange={(e) => setAltText(e.target.value)}
                    placeholder="Concise description of the image"
                    className="studio-input px-3.5 py-2 text-xs"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs font-medium text-zinc-700">
                <input
                  type="checkbox"
                  checked={includeDisclosure}
                  onChange={(e) => setIncludeDisclosure(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent)]"
                />
                Include Amazon affiliate disclosure (recommended for compliance)
              </label>
            </div>
          </section>

          {/* Step 4 */}
          <section className="studio-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 text-xs font-bold text-white">
                4
              </span>
              <Send className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="text-sm font-bold text-zinc-900">
                Target Pinterest Board
              </h2>
            </div>

            <select
              value={boardId}
              onChange={(e) => {
                const selected = boards.find((b) => b.id === e.target.value);
                setBoardId(e.target.value);
                setBoardName(selected?.name || "");
              }}
              className="studio-input px-3.5 py-2.5 text-sm"
            >
              {boards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {b.isDemo ? "(Demo)" : ""}
                </option>
              ))}
            </select>
            {boardsNote && (
              <p className="mt-2 text-xs text-zinc-500">{boardsNote}</p>
            )}
          </section>
        </div>

        {/* Right: Sticky Live Preview */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-6">
            <PinPreviewCard
              title={title}
              description={description}
              hashtags={hashtags}
              disclosure={disclosure}
              includeDisclosure={includeDisclosure}
              boardName={boardName}
              destinationUrl={amazonAffiliateUrl}
              mediaUrl={mediaUrl}
              mediaKind={mediaKind}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
