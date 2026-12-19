"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Film,
  Layers,
  Settings,
  Sparkles,
  ShieldCheck,
  Radio,
  Bot,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Pin Studio", icon: Sparkles, hint: "Build & publish" },
  {
    href: "/video-creator",
    label: "Video Creator",
    icon: Film,
    hint: "9:16 MP4 maker",
  },
  { href: "/queue", label: "Pins & Queue", icon: Layers, hint: "Drafts & live" },
  { href: "/settings", label: "Settings", icon: Settings, hint: "Tags & API keys" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [statusLabel, setStatusLabel] = useState<{
    dryRun: boolean;
    hasPinterest: boolean;
    hasTag: boolean;
    hasGemini: boolean;
  } | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) =>
        setStatusLabel({
          dryRun: Boolean(d.dryRunMode),
          hasPinterest: Boolean(d.hasPinterestToken),
          hasTag: Boolean(d.amazonAssociateTag),
          hasGemini: Boolean(d.hasGeminiApiKey),
        })
      )
      .catch(() => null);
  }, [pathname]);

  return (
    <aside className="flex w-full flex-col border-b border-[var(--border)] bg-white/85 backdrop-blur-md md:sticky md:top-0 md:h-screen md:w-[272px] md:border-b-0 md:border-r">
      <div className="flex items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f00b2d] to-[#b8001b] text-white shadow-md shadow-red-600/25">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[15px] font-extrabold tracking-tight text-zinc-950">
              PinFlow Studio
            </p>
            <p className="text-[11px] font-medium text-zinc-500">
              Amazon.in → Pinterest
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex flex-row gap-1.5 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible md:pb-0">
        {NAV_ITEMS.map(({ href, label, icon: Icon, hint }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`group relative flex shrink-0 items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm transition ${
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent)] shadow-xs ring-1 ring-red-200/70"
                  : "text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950"
              }`}
            >
              {active && (
                <span className="absolute left-0 top-2.5 hidden h-6 w-1 rounded-r-full bg-[var(--accent)] md:block" />
              )}
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                  active
                    ? "bg-white text-[var(--accent)] shadow-xs"
                    : "bg-zinc-100 text-zinc-500 group-hover:bg-white group-hover:text-zinc-900"
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="font-semibold">{label}</span>
                <span className="hidden text-[11px] font-normal text-zinc-400 md:block">
                  {hint}
                </span>
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="hidden border-t border-[var(--border)] p-4 pb-16 md:block">
        <div className="space-y-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/70 p-3.5 text-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Workspace Status
          </p>
          <div className="flex items-center justify-between">
            <span className="text-zinc-600">Publish mode</span>
            {statusLabel && !statusLabel.dryRun && statusLabel.hasPinterest ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                <Radio className="h-3 w-3" /> Live API
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                <ShieldCheck className="h-3 w-3" /> Dry-Run
              </span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-600">Amazon.in tag</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                statusLabel?.hasTag
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-zinc-200/80 text-zinc-600"
              }`}
            >
              {statusLabel?.hasTag ? "Connected" : "Not set"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-zinc-600">
              <Bot className="h-3 w-3" /> AI Writer
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                statusLabel?.hasGemini
                  ? "bg-violet-100 text-violet-800"
                  : "bg-zinc-200/80 text-zinc-600"
              }`}
            >
              {statusLabel?.hasGemini ? "Gemini" : "Template"}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
