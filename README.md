# Vod Build

Minimalist AI-assisted frontend build workspace with a split-pane chat and live second-window preview shell powered by Vite, React, Express, and Gemini.

## Deploy to Vercel

This repository is pre-configured for Vercel (Vite SPA + Express serverless API via `api/index.ts`).

### 1. Import & Configure in Vercel
- **Framework Preset**: Vite (auto-detected from `vercel.json`)
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Node.js Version**: `22.x`

### 2. Environment Variables
Set the following in **Vercel Project Settings -> Environment Variables**:

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for AI chat) | Server-side Gemini API key used by `/api/chat/stream`. |
| `VOD_DATA_DIR` | No | Optional writable directory override (defaults to `/tmp/vod-build-data` on Vercel). |

### 3. Deploy with Vercel CLI (Optional)
```bash
npm install
npx vercel --prod
```

### Vercel Serverless Notes
- `vercel.json` sets `maxDuration: 60`, configures no-buffering headers for SSE streams (`/api/chat/stream`, `/api/events`), and routes `/api/*` to the Express serverless handler.
- Because serverless `/tmp` storage is ephemeral across cold starts, workspace state is synced with the browser's IndexedDB cache.

## Local Development

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY to .env
npm run dev
```

Run tests, type-check, and production build:
```bash
npm test
npm run lint
npm run build
```
