"use client";

import { ExternalLink, ImageIcon, Video } from "lucide-react";

interface PinPreviewCardProps {
  title: string;
  description: string;
  hashtags: string[];
  disclosure: string;
  includeDisclosure: boolean;
  boardName: string;
  destinationUrl: string;
  mediaUrl: string;
  mediaKind: "image" | "video" | "none";
}

export function PinPreviewCard({
  title,
  description,
  hashtags,
  disclosure,
  includeDisclosure,
  boardName,
  destinationUrl,
  mediaUrl,
  mediaKind,
}: PinPreviewCardProps) {
  let domainLabel = "amazon.in";
  try {
    if (destinationUrl) {
      domainLabel = new URL(destinationUrl).hostname.replace(/^www\./, "");
    }
  } catch {
    domainLabel = "amazon.in";
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Live Pin Preview
        </span>
        <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
          {boardName || "Select Board"}
        </span>
      </div>

      <div className="p-4">
        <div className="relative overflow-hidden rounded-2xl bg-zinc-100">
          {mediaUrl && mediaKind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={mediaUrl}
              alt={title || "Pin preview"}
              className="aspect-[2/3] max-h-[380px] w-full object-cover"
            />
          ) : mediaUrl && mediaKind === "video" ? (
            <video
              src={mediaUrl}
              controls
              className="aspect-[2/3] max-h-[380px] w-full bg-black object-cover"
            />
          ) : (
            <div className="flex aspect-[2/3] max-h-[340px] w-full flex-col items-center justify-center gap-2 p-6 text-center text-zinc-400">
              {mediaKind === "video" ? (
                <Video className="h-10 w-10" />
              ) : (
                <ImageIcon className="h-10 w-10" />
              )}
              <p className="text-xs font-medium text-zinc-500">
                Upload a product image or video, or paste a media URL
              </p>
              <p className="text-[11px] text-zinc-400">
                Recommended ratio: 2:3 vertical (1000 × 1500)
              </p>
            </div>
          )}

          <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-white shadow">
            Save
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="truncate">{domainLabel}</span>
          </div>

          <h3 className="text-base font-bold leading-snug text-zinc-900">
            {title || "Your SEO Pinterest Pin Title"}
          </h3>

          <p className="whitespace-pre-line text-xs leading-relaxed text-zinc-600">
            {description ||
              "Generate a description with Gemini AI or write your own to preview how shoppers will see it on Pinterest."}
          </p>

          {hashtags.length > 0 && (
            <p className="text-xs font-medium text-sky-700">
              {hashtags.join(" ")}
            </p>
          )}

          {includeDisclosure && disclosure && (
            <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
              {disclosure}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
