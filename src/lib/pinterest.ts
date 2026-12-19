import { readFile } from "fs/promises";
import path from "path";
import type { AppSettings, PinDraft, PinterestBoard } from "./types";

const DEMO_BOARDS: PinterestBoard[] = [
  {
    id: "demo-board-finds",
    name: "Viral Amazon India Finds",
    description: "Demo board — connect your Pinterest token in Settings for live boards",
    pinCount: 24,
    isDemo: true,
  },
  {
    id: "demo-board-home",
    name: "Home & Kitchen Upgrades",
    description: "Demo board for home gadgets and organizers",
    pinCount: 18,
    isDemo: true,
  },
  {
    id: "demo-board-tech",
    name: "Desk Setup & Tech Gadgets",
    description: "Demo board for smart tech accessories",
    pinCount: 12,
    isDemo: true,
  },
];

function getBaseUrl(sandbox: boolean): string {
  return sandbox
    ? "https://api-sandbox.pinterest.com/v5"
    : "https://api.pinterest.com/v5";
}

export async function listPinterestBoards(
  settings: AppSettings
): Promise<{ boards: PinterestBoard[]; mode: "live" | "demo"; note: string }> {
  const token = settings.pinterestAccessToken.trim();
  if (!token) {
    return {
      boards: DEMO_BOARDS,
      mode: "demo",
      note: "Showing demo boards. Add your Pinterest API v5 Access Token in Settings to load your real boards.",
    };
  }

  try {
    const res = await fetch(`${getBaseUrl(settings.pinterestSandbox)}/boards?page_size=50`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      const errBody = await res.text();
      return {
        boards: DEMO_BOARDS,
        mode: "demo",
        note: `Pinterest API returned HTTP ${res.status}. Showing demo boards. ${errBody.slice(0, 140)}`,
      };
    }

    const data = await res.json();
    const items = Array.isArray(data?.items) ? data.items : [];
    const boards: PinterestBoard[] = items.map(
      (b: { id: string; name: string; description?: string; pin_count?: number }) => ({
        id: b.id,
        name: b.name,
        description: b.description || "",
        pinCount: b.pin_count ?? 0,
        isDemo: false,
      })
    );

    return {
      boards: boards.length > 0 ? boards : DEMO_BOARDS,
      mode: boards.length > 0 ? "live" : "demo",
      note:
        boards.length > 0
          ? `Connected to Pinterest API v5 (${settings.pinterestSandbox ? "Sandbox" : "Production"}).`
          : "Connected, but no boards found yet. Create a board on Pinterest first.",
    };
  } catch (err) {
    return {
      boards: DEMO_BOARDS,
      mode: "demo",
      note: `Could not reach Pinterest API: ${
        err instanceof Error ? err.message : "unknown error"
      }`,
    };
  }
}

export function composeFullDescription(
  pin: Pick<PinDraft, "description" | "hashtags" | "includeDisclosure">,
  defaultDisclosure: string
): string {
  const parts: string[] = [];
  if (pin.description.trim()) parts.push(pin.description.trim());
  const tags = (pin.hashtags || []).filter(Boolean).join(" ");
  if (tags) parts.push(tags);
  if (pin.includeDisclosure && defaultDisclosure.trim()) {
    parts.push(defaultDisclosure.trim());
  }
  const combined = parts.join("\n\n").trim();
  return combined.length <= 500 ? combined : `${combined.slice(0, 497).trimEnd()}…`;
}

async function resolveMediaSource(
  mediaUrl: string,
  mediaKind: PinDraft["mediaKind"]
): Promise<Record<string, unknown> | null> {
  const trimmed = mediaUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("/uploads/")) {
    const filePath = path.join(process.cwd(), "public", trimmed);
    const buf = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";
    if (mediaKind === "video") {
      throw new Error(
        "Direct local video upload to Pinterest requires the multi-step /v5/media registration flow. Use an image or a public HTTPS video/image URL for one-click publish."
      );
    }
    return {
      source_type: "image_base64",
      content_type: contentType,
      data: buf.toString("base64"),
    };
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    if (mediaKind === "video") {
      throw new Error(
        "Pinterest API v5 video Pins require /v5/media upload first. For now, upload/link an image thumbnail to publish directly via API v5."
      );
    }
    return {
      source_type: "image_url",
      url: trimmed,
    };
  }

  return null;
}

export interface PublishResult {
  mode: "live" | "simulated";
  status: "published" | "simulated" | "failed";
  pinterestPinId?: string;
  pinterestPinUrl?: string;
  message: string;
}

export async function publishPinToPinterest(
  pin: PinDraft,
  settings: AppSettings
): Promise<PublishResult> {
  const token = settings.pinterestAccessToken.trim();
  const fullDescription = composeFullDescription(pin, settings.defaultDisclosure);

  if (settings.dryRunMode || !token) {
    const fakeId = `sim_${Date.now().toString(36)}`;
    return {
      mode: "simulated",
      status: "simulated",
      pinterestPinId: fakeId,
      pinterestPinUrl: undefined,
      message: !token
        ? "Simulated publish succeeded (no Pinterest Access Token set yet). Connect your token in Settings to post live."
        : "Simulated publish succeeded (Dry-Run Mode is ON). Turn off Dry-Run Mode in Settings to post live.",
    };
  }

  if (!pin.boardId || pin.boardId.startsWith("demo-")) {
    return {
      mode: "live",
      status: "failed",
      message: "Please select a real Pinterest board before publishing live.",
    };
  }

  let mediaSource: Record<string, unknown> | null = null;
  try {
    mediaSource = await resolveMediaSource(pin.mediaUrl, pin.mediaKind);
  } catch (err) {
    return {
      mode: "live",
      status: "failed",
      message: err instanceof Error ? err.message : "Invalid media source.",
    };
  }

  if (!mediaSource) {
    return {
      mode: "live",
      status: "failed",
      message: "Please attach a product image (upload or HTTPS URL) before publishing.",
    };
  }

  const payload = {
    board_id: pin.boardId,
    title: pin.title.slice(0, 100),
    description: fullDescription,
    link: pin.amazonAffiliateUrl,
    alt_text: (pin.altText || pin.title).slice(0, 500),
    media_source: mediaSource,
  };

  try {
    const res = await fetch(`${getBaseUrl(settings.pinterestSandbox)}/pins`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        mode: "live",
        status: "failed",
        message: `Pinterest API error (HTTP ${res.status}): ${
          data?.message || JSON.stringify(data).slice(0, 180)
        }`,
      };
    }

    const pinId = data?.id as string | undefined;
    return {
      mode: "live",
      status: "published",
      pinterestPinId: pinId,
      pinterestPinUrl: pinId ? `https://www.pinterest.com/pin/${pinId}/` : undefined,
      message: "Pin published live to Pinterest!",
    };
  } catch (err) {
    return {
      mode: "live",
      status: "failed",
      message: `Network error calling Pinterest API: ${
        err instanceof Error ? err.message : "unknown error"
      }`,
    };
  }
}
