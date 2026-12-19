# PinFlow Studio

Local web dashboard for turning Instagram Reels or product keywords into **Amazon.in affiliate Pinterest Pins** with AI-generated SEO titles, descriptions, hashtags, and compliance disclosures.

## Features

1. **Source Video / Keyword Finder** — Paste an Instagram Reel/Post URL or product keyword to generate quick `amazon.in` product search links and attach your own/licensed image or video.
2. **Amazon.in Affiliate Link Tagger** — Automatically detects ASINs from `amazon.in` URLs (and preserves short `amzn.to` / `amzn.in` links) and appends your Associate tracking tag (`?tag=yourtag-21`).
3. **Gemini AI SEO Copywriting** — Generates Pinterest-optimized titles, descriptions, hashtags, and alt text (with an automatic built-in template fallback when no API key is configured).
4. **Live Pin Preview & Publishing** — Preview the Pin card in real time, save drafts to the local Queue, test safely in **Dry-Run Mode**, or publish live through **Pinterest API v5**.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Configuration

Go to **Settings** inside the app (stored locally in `data/store.json`):
- **Amazon.in Associate Tag** (e.g. `yourname-21`)
- **Gemini API Key** (optional; enables Gemini AI copywriting)
- **Pinterest API v5 Access Token** (optional; scopes `boards:read`, `pins:write`)
- **Dry-Run Mode** (enabled by default so you can test safely before posting live)

> **Note:** For copyright and platform compliance, only upload media you own or have permission to share, and keep the Amazon affiliate disclosure enabled on every Pin.
