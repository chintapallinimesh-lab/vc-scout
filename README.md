# VC Scout — VC Intelligence & Live Enrichment

A production-quality MVP for venture capital users to discover companies, open company profiles, enrich them with live public web data, and save them to lists.

## Tech Stack

- **Next.js 16** (App Router), **TypeScript**, **Tailwind CSS 4**, **shadcn/ui**-style components (Radix UI + CVA + Tailwind)
- **Data**: Mock companies JSON; notes, lists, and saved searches persisted in **localStorage** (no database)
- **Enrichment**: Server-side API route `/api/enrich` that fetches public web pages and uses an LLM to extract structured info; API keys stay on the server

## Setup

1. **Clone and install**

   ```bash
   cd vc-scout
   npm install
   ```

2. **Environment variables**

   Copy `.env.example` to `.env.local` and configure:

   - `OPENAI_API_KEY` — Required for live enrichment. Without it, the Enrich button will return a message asking you to set the key. Get a key from [OpenAI API keys](https://platform.openai.com/api-keys).

   ```bash
   cp .env.example .env.local
   # Edit .env.local and add OPENAI_API_KEY=sk-...
   ```

3. **Run**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). You’ll be redirected to `/companies`.

## Environment Variable Configuration

| Variable          | Required | Description                                      |
|------------------|----------|--------------------------------------------------|
| `OPENAI_API_KEY` | Yes*     | OpenAI API key for LLM extraction in enrichment. *Without it, enrichment returns a placeholder message. |

All secrets are read only in server code (e.g. `app/api/enrich/route.ts`). The frontend never sees API keys.

## Product Overview

- **Companies** — Table of mock companies with search, sortable columns, and pagination. Open a row to view the company profile.
- **Company profile** — Overview, editable notes (persisted in localStorage), “Save to list”, and **Enrich** button that calls the server to fetch public website content and extract summary, bullets, keywords, signals, and sources.
- **Lists** — Create lists, add/remove companies, export as CSV or JSON.
- **Saved Searches** — Save current search from the Companies page; stored in localStorage. Run a saved search to go back to Companies with that query.

## Enrichment Flow

1. User clicks **Enrich** on a company profile.
2. Frontend sends `POST /api/enrich` with `{ "url": "<company website>" }`. No API keys are sent from the client.
3. Server:
   - Normalizes the URL and checks an **in-memory cache** (per-URL, 1-hour TTL). On cache hit, returns cached result.
   - Fetches public pages: homepage and common paths (`/about`, `/about-us`, `/blog`) on the same origin. Only public HTTP/HTTPS; no auth or bypassing access controls.
   - Strips HTML to plain text (naive script/style removal), then sends a subset to the LLM (OpenAI) with a structured prompt.
   - LLM returns: 1–2 sentence summary, 3–6 bullet points, 5–10 keywords, 2–4 derived signals, and source URLs with timestamps.
   - Caches the result and returns JSON to the client.
4. Frontend stores the result in localStorage (per company), shows “Last enriched at”, and displays the enrichment card.

## Product Decisions and Tradeoffs

- **localStorage instead of a database** — Keeps the MVP simple and deployable without a backend DB. Data is per-browser and not shared across devices; suitable for an internal tool.
- **In-memory cache for enrichment** — Reduces duplicate calls to the same URL within the same process. Cache is lost on server restart; no distributed cache for MVP.
- **Public pages only** — We only fetch URLs that are publicly accessible. No scraping behind login or bypassing rate limits.
- **OpenAI for extraction** — Good quality and simple to integrate. Could be swapped for another provider by changing the API call in `app/api/enrich/route.ts`.
- **No auth** — Per requirements; the app is an internal tool. Add auth (e.g. NextAuth) and move lists/notes to a DB when moving to multi-user production.

## Known Limitations and Future Improvements

- **Enrichment**: Only fetches a few common paths (/, /about, /blog). Could add sitemap-based discovery or configurable paths.
- **Cache**: In-memory only; not shared across Vercel serverless instances. Consider Redis or Vercel KV for production.
- **Rate limits**: No rate limiting on `/api/enrich`; add throttling per IP or per user when auth exists.
- **Saved searches**: “Run search” navigates to Companies with `?q=...`; the table filters client-side. For very large datasets, server-side search would be needed.
- **Lists export**: CSV/JSON export uses only in-memory company data (from the mock JSON). Companies not in the seed data appear as IDs only in exports.
- **Responsive**: Sidebar becomes a bottom nav on small screens; tables can scroll horizontally.

## Deployment (Vercel)

1. Push to GitHub and import the project in Vercel.
2. Set `OPENAI_API_KEY` in Project Settings → Environment Variables.
3. Deploy. The app is static-friendly except for `/api/enrich`, which runs as serverless.

## Scripts

- `npm run dev` — Development server
- `npm run build` — Production build
- `npm run start` — Run production server
- `npm run lint` — Run ESLint
