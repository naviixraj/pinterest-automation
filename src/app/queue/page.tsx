"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Plus,
  Send,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import type { PinDraft, PinStatus } from "@/lib/types";

const STATUS_BADGE: Record<
  PinStatus,
  { label: string; className: string; icon: typeof Clock }
> = {
  draft: {
    label: "Draft",
    className: "bg-zinc-100 text-zinc-700",
    icon: Clock,
  },
  simulated: {
    label: "Simulated",
    className: "bg-amber-100 text-amber-800",
    icon: CheckCircle2,
  },
  published: {
    label: "Published",
    className: "bg-emerald-100 text-emerald-800",
    icon: CheckCircle2,
  },
  failed: {
    label: "Failed",
    className: "bg-red-100 text-red-800",
    icon: AlertTriangle,
  },
};

export default function QueuePage() {
  const [pins, setPins] = useState<PinDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | PinStatus>("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadPins() {
    setLoading(true);
    try {
      const res = await fetch("/api/pins");
      const data = await res.json();
      setPins(data.pins || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPins();
  }, []);

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      await fetch(`/api/pins/${id}`, { method: "DELETE" });
      setPins((prev) => prev.filter((p) => p.id !== id));
    } finally {
      setBusyId(null);
    }
  }

  async function handlePublish(pin: PinDraft) {
    setBusyId(pin.id);
    try {
      const res = await fetch("/api/pinterest/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pin),
      });
      const data = await res.json();
      if (data.pin) {
        setPins((prev) => prev.map((p) => (p.id === data.pin.id ? data.pin : p)));
      }
    } finally {
      setBusyId(null);
    }
  }

  const visible =
    filter === "all" ? pins : pins.filter((p) => p.status === filter);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <span className="studio-eyebrow">Pipeline</span>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950">
            Pins & Queue
          </h1>
          <p className="text-sm text-zinc-500">
            Review saved drafts, simulated publishes, and live Pinterest Pins.
          </p>
        </div>
        <Link href="/" className="studio-btn-primary px-5 py-2.5 text-sm">
          <Plus className="h-4 w-4" />
          Create New Pin
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Pins", value: pins.length, color: "text-zinc-950" },
          {
            label: "Drafts",
            value: pins.filter((p) => p.status === "draft").length,
            color: "text-zinc-700",
          },
          {
            label: "Simulated",
            value: pins.filter((p) => p.status === "simulated").length,
            color: "text-amber-700",
          },
          {
            label: "Published",
            value: pins.filter((p) => p.status === "published").length,
            color: "text-emerald-700",
          },
        ].map((stat) => (
          <div key={stat.label} className="studio-card px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {stat.label}
            </p>
            <p className={`mt-1 text-2xl font-extrabold ${stat.color}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "draft", "simulated", "published", "failed"] as const).map(
          (tab) => {
            const count =
              tab === "all"
                ? pins.length
                : pins.filter((p) => p.status === tab).length;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  filter === tab
                    ? "bg-zinc-900 text-white"
                    : "bg-white text-zinc-600 ring-1 ring-[var(--border)] hover:bg-zinc-50"
                }`}
              >
                {tab} ({count})
              </button>
            );
          }
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-zinc-400">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-white p-12 text-center">
          <p className="text-sm font-semibold text-zinc-800">No pins here yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Head to Pin Studio to create your first Amazon.in affiliate Pin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((pin) => {
            const badge = STATUS_BADGE[pin.status];
            const BadgeIcon = badge.icon;
            return (
              <article
                key={pin.id}
                className="studio-card flex flex-col overflow-hidden"
              >
                <div className="relative h-44 w-full bg-zinc-100">
                  {pin.mediaUrl && pin.mediaKind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pin.mediaUrl}
                      alt={pin.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-zinc-400">
                      {pin.mediaKind === "video" ? "Video attached" : "No media"}
                    </div>
                  )}
                  <span
                    className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${badge.className}`}
                  >
                    <BadgeIcon className="h-3 w-3" />
                    {badge.label}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[11px] font-medium text-zinc-500">
                    {pin.boardName}
                  </p>
                  <h3 className="mt-1 line-clamp-2 text-sm font-bold text-zinc-900">
                    {pin.title || pin.productName || "Untitled Pin"}
                  </h3>
                  <p className="mt-1.5 line-clamp-3 text-xs text-zinc-600">
                    {pin.description}
                  </p>

                  {pin.errorMessage && (
                    <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700">
                      {pin.errorMessage}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                    <div className="flex items-center gap-1.5">
                      {pin.amazonAffiliateUrl && (
                        <a
                          href={pin.amazonAffiliateUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                          Amazon <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {pin.pinterestPinUrl && (
                        <a
                          href={pin.pinterestPinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--accent)] hover:bg-red-50"
                        >
                          Pin <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {pin.status !== "published" && (
                        <button
                          type="button"
                          onClick={() => handlePublish(pin)}
                          disabled={busyId === pin.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
                        >
                          {busyId === pin.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Send className="h-3 w-3" />
                          )}
                          Post
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(pin.id)}
                        disabled={busyId === pin.id}
                        aria-label="Delete pin"
                        className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
