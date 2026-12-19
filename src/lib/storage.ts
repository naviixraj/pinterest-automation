import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import type { AppSettings, PinDraft, PublicSettings, StoreData } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

export const DEFAULT_SETTINGS: AppSettings = {
  amazonAssociateTag: process.env.AMAZON_ASSOCIATE_TAG || "",
  amazonMarketplace: "amazon.in",
  defaultDisclosure:
    "As an Amazon Associate I earn from qualifying purchases. #ad #affiliate",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  pinterestAccessToken: process.env.PINTEREST_ACCESS_TOKEN || "",
  pinterestSandbox: false,
  defaultBoardId: "demo-board-finds",
  defaultBoardName: "Viral Amazon India Finds",
  dryRunMode: true,
};

function createEmptyStore(): StoreData {
  return {
    settings: { ...DEFAULT_SETTINGS },
    pins: [],
  };
}

export async function readStore(): Promise<StoreData> {
  try {
    const raw = await readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
      pins: Array.isArray(parsed.pins) ? parsed.pins : [],
    };
  } catch {
    return createEmptyStore();
  }
}

export async function writeStore(store: StoreData): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
}

function maskSecret(secret: string): string {
  const trimmed = secret.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

export function toPublicSettings(settings: AppSettings): PublicSettings {
  return {
    amazonAssociateTag: settings.amazonAssociateTag,
    amazonMarketplace: settings.amazonMarketplace,
    defaultDisclosure: settings.defaultDisclosure,
    geminiModel: settings.geminiModel,
    hasGeminiApiKey: Boolean(settings.geminiApiKey.trim()),
    geminiApiKeyMasked: maskSecret(settings.geminiApiKey),
    hasPinterestToken: Boolean(settings.pinterestAccessToken.trim()),
    pinterestTokenMasked: maskSecret(settings.pinterestAccessToken),
    pinterestSandbox: settings.pinterestSandbox,
    defaultBoardId: settings.defaultBoardId,
    defaultBoardName: settings.defaultBoardName,
    dryRunMode: settings.dryRunMode,
  };
}

export async function getPins(): Promise<PinDraft[]> {
  const store = await readStore();
  return [...store.pins].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export async function getPinById(id: string): Promise<PinDraft | null> {
  const store = await readStore();
  return store.pins.find((p) => p.id === id) || null;
}

export async function upsertPin(pin: PinDraft): Promise<PinDraft> {
  const store = await readStore();
  const idx = store.pins.findIndex((p) => p.id === pin.id);
  if (idx >= 0) {
    store.pins[idx] = pin;
  } else {
    store.pins.unshift(pin);
  }
  await writeStore(store);
  return pin;
}

export async function deletePin(id: string): Promise<boolean> {
  const store = await readStore();
  const before = store.pins.length;
  store.pins = store.pins.filter((p) => p.id !== id);
  if (store.pins.length === before) return false;
  await writeStore(store);
  return true;
}
