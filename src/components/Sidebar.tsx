"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Film, Layers, Settings, Sparkles, ShieldCheck, Radio } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Pin Studio", icon: Sparkles },
  { href: "/video-creator", label: "Video Creator", icon: Film },
  { href: "/queue", label: "Pins & Queue", icon: Layers },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const [statusLabel, setStatusLabel] = useState<{
    dryRun: boolean;
    hasPinterest: boolean;
    hasTag: boolean;
  } | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) =>
        setStatusLabel({
          dryRun: Boolean(d.dryRunMode),
          hasPinterest: Boolean(d.hasPinterestToken),
          hasTag: Boolean(d.amazonAssociateTag),
        })
      )
      .catch(() => null);
  }, [pathname]);

  return (
    <aside className="flex w-full flex-col border-b border-[var(--border)] bg-[var(--surface)] md:sticky md:top-0 md:h-screen md:w-64 md:border-b-0 md:border-r">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-sm">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-bold tracking-tight text-zinc-900">
            PinFlow Studio
          </p>
          <p className="text-xs text-zinc-500">IG → Amazon.in → Pinterest</p>
        </div>
      </div>

      <nav className="flex flex-row gap-1 px-3 pb-3 md:flex-1 md:flex-col md:pb-0">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="hidden border-t border-[var(--border)] p-4 md:block">
        <div className="space-y-2 rounded-xl bg-[var(--surface-muted)] p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">Publish mode</span>
            {statusLabel && !statusLabel.dryRun && statusLabel.hasPinterest ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <Radio className="h-3 w-3" /> Live API
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                <ShieldCheck className="h-3 w-3" /> Dry-Run
              </span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">Amazon.in tag</span>
            <span
              className={`font-medium ${
                statusLabel?.hasTag ? "text-emerald-700" : "text-zinc-500"
              }`}
            >
              {statusLabel?.hasTag ? "Configured" : "Not set"}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
