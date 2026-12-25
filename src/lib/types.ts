export type PinStatus = "draft" | "simulated" | "published" | "failed";
export type MediaKind = "image" | "video" | "none";

export interface PinDraft {
  id: string;
  productName: string;
  keyword: string;
  instagramUrl: string;
  instagramCaption: string;
  amazonRawUrl: string;
  amazonAsin: string | null;
  amazonAffiliateUrl: string;
  title: string;
  description: string;
  hashtags: string[];
  altText: string;
  includeDisclosure: boolean;
  boardId: string;
  boardName: string;
  mediaKind: MediaKind;
  mediaUrl: string;
  coverImageUrl?: string;
  status: PinStatus;
  pinterestPinId?: string;
  pinterestPinUrl?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface AppSettings {
  amazonAssociateTag: string;
  amazonMarketplace: "amazon.in" | "amazon.com" | "amazon.co.uk";
  defaultDisclosure: string;
  geminiApiKey: string;
  geminiModel: string;
  pinterestAccessToken: string;
  pinterestSandbox: boolean;
  defaultBoardId: string;
  defaultBoardName: string;
  dryRunMode: boolean;
}

export interface PublicSettings {
  amazonAssociateTag: string;
  amazonMarketplace: "amazon.in" | "amazon.com" | "amazon.co.uk";
  defaultDisclosure: string;
  geminiModel: string;
  hasGeminiApiKey: boolean;
  geminiApiKeyMasked: string;
  hasPinterestToken: boolean;
  pinterestTokenMasked: string;
  pinterestSandbox: boolean;
  defaultBoardId: string;
  defaultBoardName: string;
  dryRunMode: boolean;
}

export interface PinterestBoard {
  id: string;
  name: string;
  description?: string;
  pinCount?: number;
  isDemo?: boolean;
}

export interface StoreData {
  settings: AppSettings;
  pins: PinDraft[];
}
