"use client";

import { ExternalLink, ImageIcon, ShieldCheck, Video } from "lucide-react";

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
    <div className="pin-preview-shell overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/70 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
            Live Pin Preview
          </span>
        </div>
        <span className="max-w-[160px] truncate rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-zinc-700 ring-1 ring-zinc-200">
          {boardName || "Select Board"}
        </span>
      </div>

      <div className="p-4">
        <div className="group relative overflow-hidden rounded-2xl bg-zinc-100 ring-1 ring-black/5">
          {mediaUrl && mediaKind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={mediaUrl}
              alt={title || "Pin preview"}
              className="aspect-[2/3] max-h-[390px] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            />
          ) : mediaUrl && mediaKind === "video" ? (
            <video
              src={mediaUrl}
              controls
              className="aspect-[2/3] max-h-[390px] w-full bg-black object-cover"
            />
          ) : (
            <div className="flex aspect-[2/3] max-h-[340px] w-full flex-col items-center justify-center gap-2.5 bg-gradient-to-b from-zinc-50 to-zinc-100 p-6 text-center text-zinc-400">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200/80">
                {mediaKind === "video" ? (
                  <Video className="h-7 w-7 text-zinc-400" />
                ) : (
                  <ImageIcon className="h-7 w-7 text-zinc-400" />
                )}
              </div>
              <p className="text-xs font-semibold text-zinc-600">
                Upload a product image or 9:16 video
              </p>
              <p className="text-[11px] text-zinc-400">
                Recommended: 2:3 vertical (1000 × 1500) or 9:16 video
              </p>
            </div>
          )}

          <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-gradient-to-br from-[#f00b2d] to-[#c4001d] px-4 py-1.5 text-xs font-bold text-white shadow-lg shadow-red-900/30">
            Save
          </div>

          <div className="pointer-events-none absolute bottom-3 left-3 inline-flex max-w-[85%] items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
            <ExternalLink className="h-3 w-3 shrink-0" />
            <span className="truncate">{domainLabel}</span>
          </div>
        </div>

        <div className="mt-4 space-y-3 px-1">
          <h3 className="text-[17px] font-extrabold leading-snug tracking-tight text-zinc-950">
            {title || "Your SEO Pinterest Pin Title"}
          </h3>

          <p className="whitespace-pre-line text-[13px] leading-relaxed text-zinc-600">
            {description ||
              "Generate a description with Gemini AI or type your own to preview how shoppers will see this Pin."}
          </p>

          {hashtags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {hashtags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200/70"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {includeDisclosure && disclosure && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/90 px-3 py-2 text-[11px] font-medium text-amber-900">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>{disclosure}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
