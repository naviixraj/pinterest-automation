"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Loader2, Save, ShieldCheck } from "lucide-react";
import type { PublicSettings } from "@/lib/types";

export default function SettingsPage() {
  const [loaded, setLoaded] = useState<PublicSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  const [amazonAssociateTag, setAmazonAssociateTag] = useState("");
  const [amazonMarketplace, setAmazonMarketplace] = useState<
    "amazon.in" | "amazon.com" | "amazon.co.uk"
  >("amazon.in");
  const [defaultDisclosure, setDefaultDisclosure] = useState("");
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [geminiModel, setGeminiModel] = useState("gemini-2.5-flash");
  const [pinterestAccessToken, setPinterestAccessToken] = useState("");
  const [pinterestSandbox, setPinterestSandbox] = useState(false);
  const [dryRunMode, setDryRunMode] = useState(true);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s: PublicSettings) => {
        setLoaded(s);
        setAmazonAssociateTag(s.amazonAssociateTag);
        setAmazonMarketplace(s.amazonMarketplace);
        setDefaultDisclosure(s.defaultDisclosure);
        setGeminiModel(s.geminiModel);
        setPinterestSandbox(s.pinterestSandbox);
        setDryRunMode(s.dryRunMode);
      })
      .catch(() => null);
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      const payload: Record<string, unknown> = {
        amazonAssociateTag,
        amazonMarketplace,
        defaultDisclosure,
        geminiModel,
        pinterestSandbox,
        dryRunMode,
      };
      if (geminiApiKey.trim()) payload.geminiApiKey = geminiApiKey.trim();
      if (pinterestAccessToken.trim())
        payload.pinterestAccessToken = pinterestAccessToken.trim();

      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const updated = (await res.json()) as PublicSettings;
      setLoaded(updated);
      setGeminiApiKey("");
      setPinterestAccessToken("");
      setSavedMsg("Settings saved locally.");
      setTimeout(() => setSavedMsg(""), 4000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Settings
        </h1>
        <p className="text-sm text-zinc-500">
          Configure your Amazon.in Associates tag, Gemini API key, and Pinterest
          API v5 credentials. All settings stay locally on your PC in{" "}
          <code className="rounded bg-zinc-200/70 px-1 py-0.5 text-xs">
            data/store.json
          </code>
          .
        </p>
      </header>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        {/* Amazon Associates */}
        <section className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-sm font-bold text-zinc-900">
            Amazon Associates Account
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Associate Tracking Tag
              </label>
              <input
                type="text"
                value={amazonAssociateTag}
                onChange={(e) => setAmazonAssociateTag(e.target.value)}
                placeholder="e.g. yourname-21"
                className="w-full rounded-xl border border-[var(--border)] bg-zinc-50 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-900 focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Marketplace
              </label>
              <select
                value={amazonMarketplace}
                onChange={(e) =>
                  setAmazonMarketplace(
                    e.target.value as "amazon.in" | "amazon.com" | "amazon.co.uk"
                  )
                }
                className="w-full rounded-xl border border-[var(--border)] bg-zinc-50 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-900 focus:bg-white"
              >
                <option value="amazon.in">Amazon.in (India)</option>
                <option value="amazon.com">Amazon.com (US)</option>
                <option value="amazon.co.uk">Amazon.co.uk (UK)</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-xs font-medium text-zinc-600">
              Default Affiliate Disclosure
            </label>
            <input
              type="text"
              value={defaultDisclosure}
              onChange={(e) => setDefaultDisclosure(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-zinc-50 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-900 focus:bg-white"
            />
          </div>
        </section>

        {/* Gemini AI */}
        <section className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
              <KeyRound className="h-4 w-4 text-violet-600" />
              Gemini AI Copywriting
            </h2>
            {loaded?.hasGeminiApiKey && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                Saved: {loaded.geminiApiKeyMasked}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Gemini API Key (leave blank to keep existing)
              </label>
              <input
                type="password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIza..."
                className="w-full rounded-xl border border-[var(--border)] bg-zinc-50 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-900 focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Gemini Model
              </label>
              <input
                type="text"
                value={geminiModel}
                onChange={(e) => setGeminiModel(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-zinc-50 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-900 focus:bg-white"
              />
            </div>
          </div>
          <p className="mt-2 text-xs text-zinc-500">
            Without a Gemini key, PinFlow Studio uses its built-in SEO template
            generator automatically.
          </p>
        </section>

        {/* Pinterest API v5 */}
        <section className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
              <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
              Pinterest API v5
            </h2>
            {loaded?.hasPinterestToken && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                Saved: {loaded.pinterestTokenMasked}
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Access Token (scopes: boards:read, pins:write)
              </label>
              <input
                type="password"
                value={pinterestAccessToken}
                onChange={(e) => setPinterestAccessToken(e.target.value)}
                placeholder="pina_..."
                className="w-full rounded-xl border border-[var(--border)] bg-zinc-50 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-900 focus:bg-white"
              />
            </div>

            <div className="space-y-2.5">
              <label className="flex items-center gap-2.5 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={dryRunMode}
                  onChange={(e) => setDryRunMode(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent)]"
                />
                <span>
                  <strong>Safe Dry-Run Mode</strong> — simulate publishing
                  instead of posting live Pins
                </span>
              </label>

              <label className="flex items-center gap-2.5 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={pinterestSandbox}
                  onChange={(e) => setPinterestSandbox(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent)]"
                />
                <span>Use Pinterest Sandbox API (`api-sandbox.pinterest.com`)</span>
              </label>
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Settings
        </button>
      </form>
    </div>
  );
}
