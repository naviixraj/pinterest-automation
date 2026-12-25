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

async function readLocalUpload(localUrl: string): Promise<{
  buffer: Buffer;
  contentType: string;
  filename: string;
}> {
  const safeUrl = localUrl.replace(/^\/+/, "");
  const filePath = path.join(process.cwd(), "public", safeUrl);
  const buffer = await readFile(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : ext === ".mp4"
          ? "video/mp4"
          : ext === ".mov"
            ? "video/quicktime"
            : "image/jpeg";
  return { buffer, contentType, filename: path.basename(filePath) };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function uploadVideoToPinterestMedia(params: {
  baseUrl: string;
  token: string;
  videoUrl: string;
  coverImageUrl?: string;
}): Promise<Record<string, unknown>> {
  // 1. Register video upload with Pinterest API v5
  const registerRes = await fetch(`${params.baseUrl}/media`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ media_type: "video" }),
  });

  const regData = await registerRes.json().catch(() => ({}));
  if (!registerRes.ok || !regData?.media_id || !regData?.upload_url) {
    throw new Error(
      `Pinterest /v5/media registration failed (HTTP ${registerRes.status}): ${
        regData?.message || JSON.stringify(regData).slice(0, 160)
      }`
    );
  }

  const mediaId = String(regData.media_id);
  const uploadUrl = String(regData.upload_url);
  const uploadParams = (regData.upload_parameters || {}) as Record<string, string>;

  // 2. Load MP4 bytes (local /uploads/ or HTTPS URL)
  let videoBuffer: Buffer;
  let videoFilename = "pin_video.mp4";
  let videoMime = "video/mp4";

  if (params.videoUrl.startsWith("/uploads/")) {
    const file = await readLocalUpload(params.videoUrl);
    videoBuffer = file.buffer;
    videoFilename = file.filename;
    videoMime = file.contentType;
  } else if (
    params.videoUrl.startsWith("http://") ||
    params.videoUrl.startsWith("https://")
  ) {
    const dl = await fetch(params.videoUrl);
    if (!dl.ok) {
      throw new Error(`Could not download video URL (HTTP ${dl.status}).`);
    }
    videoBuffer = Buffer.from(await dl.arrayBuffer());
  } else {
    throw new Error("Unsupported video URL. Generate a video or paste an HTTPS MP4 URL.");
  }

  // 3. Upload MP4 via multipart form-data to Pinterest's signed upload_url
  const form = new FormData();
  for (const [k, v] of Object.entries(uploadParams)) {
    form.append(k, String(v));
  }
  form.append(
    "file",
    new Blob([new Uint8Array(videoBuffer)], { type: videoMime }),
    videoFilename
  );

  const uploadRes = await fetch(uploadUrl, {
    method: "POST",
    body: form,
  });
  if (!uploadRes.ok && uploadRes.status !== 204) {
    const errText = await uploadRes.text().catch(() => "");
    throw new Error(
      `Video file upload to Pinterest storage failed (HTTP ${uploadRes.status}): ${errText.slice(0, 160)}`
    );
  }

  // 4. Poll /v5/media/{media_id} until Pinterest finishes processing
  let ready = false;
  for (let attempt = 0; attempt < 20; attempt++) {
    await sleep(2000);
    const statusRes = await fetch(`${params.baseUrl}/media/${encodeURIComponent(mediaId)}`, {
      headers: { Authorization: `Bearer ${params.token}` },
      cache: "no-store",
    });
    if (!statusRes.ok) continue;
    const statusData = await statusRes.json().catch(() => ({}));
    const status = String(statusData?.status || "").toLowerCase();
    if (status === "succeeded") {
      ready = true;
      break;
    }
    if (status === "failed") {
      throw new Error("Pinterest video processing failed on their server.");
    }
  }

  if (!ready) {
    throw new Error(
      "Pinterest is still processing the video upload. Please wait a moment and retry posting from Queue."
    );
  }

  // 5. Attach extracted JPG cover image when available, otherwise use keyframe
  const mediaSource: Record<string, unknown> = {
    source_type: "video_id",
    media_id: mediaId,
  };

  if (params.coverImageUrl?.startsWith("/uploads/")) {
    try {
      const cover = await readLocalUpload(params.coverImageUrl);
      mediaSource.cover_image_content_type = cover.contentType;
      mediaSource.cover_image_data = cover.buffer.toString("base64");
    } catch {
      mediaSource.cover_image_key_frame_time = 250;
    }
  } else {
    mediaSource.cover_image_key_frame_time = 250;
  }

  return mediaSource;
}

async function resolveMediaSource(
  pin: PinDraft,
  baseUrl: string,
  token: string
): Promise<Record<string, unknown> | null> {
  const trimmed = pin.mediaUrl.trim();
  if (!trimmed) return null;

  if (pin.mediaKind === "video") {
    return uploadVideoToPinterestMedia({
      baseUrl,
      token,
      videoUrl: trimmed,
      coverImageUrl: pin.coverImageUrl,
    });
  }

  if (trimmed.startsWith("/uploads/")) {
    const file = await readLocalUpload(trimmed);
    return {
      source_type: "image_base64",
      content_type: file.contentType,
      data: file.buffer.toString("base64"),
    };
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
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
  const baseUrl = getBaseUrl(settings.pinterestSandbox);
  const fullDescription = composeFullDescription(pin, settings.defaultDisclosure);

  if (settings.dryRunMode || !token) {
    const fakeId = `sim_${Date.now().toString(36)}`;
    const kindLabel = pin.mediaKind === "video" ? "Video Pin" : "Pin";
    return {
      mode: "simulated",
      status: "simulated",
      pinterestPinId: fakeId,
      pinterestPinUrl: undefined,
      message: !token
        ? `Simulated ${kindLabel} publish succeeded (no Pinterest Access Token set yet). Connect your token in Settings to post live.`
        : `Simulated ${kindLabel} publish succeeded (Dry-Run Mode is ON). Turn off Dry-Run Mode in Settings to post live.`,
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
    mediaSource = await resolveMediaSource(pin, baseUrl, token);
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
      message: "Please attach a product image or generated 9:16 video before publishing.",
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
    const res = await fetch(`${baseUrl}/pins`, {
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
