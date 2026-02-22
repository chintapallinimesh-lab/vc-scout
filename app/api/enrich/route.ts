import { NextRequest, NextResponse } from "next/server";
import type { EnrichmentResult } from "@/types";

/**
 * In-memory cache for enrichment results by normalized URL.
 * Key: URL string, Value: { result, cachedAt }
 */
const enrichmentCache = new Map<
  string,
  { result: EnrichmentResult; cachedAt: number }
>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function normalizeUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    u.search = "";
    return u.origin + u.pathname.replace(/\/+$/, "") || u.origin + "/";
  } catch {
    return url;
  }
}

function isCacheValid(entry: { cachedAt: number }): boolean {
  return Date.now() - entry.cachedAt < CACHE_TTL_MS;
}

/**
 * Fetch public HTML from a URL. No auth, no bypassing access controls.
 */
async function fetchPublicHtml(url: string): Promise<{ html: string; url: string }> {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; VCScout/1.0; +https://github.com/vc-scout)",
    },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  return { html, url: res.url };
}

/**
 * Try common paths (/, /about, /blog) for the same origin.
 */
async function gatherPages(baseUrl: string): Promise<{ url: string; html: string }[]> {
  const pages: { url: string; html: string }[] = [];
  let origin: string;
  try {
    origin = new URL(baseUrl).origin;
  } catch {
    return pages;
  }

  const paths = ["/", "/about", "/about-us", "/blog"];
  for (const path of paths) {
    const url = `${origin}${path}`;
    if (pages.some((p) => p.url === url)) continue;
    try {
      const { html, url: finalUrl } = await fetchPublicHtml(url);
      pages.push({ url: finalUrl, html: html.slice(0, 80_000) });
    } catch {
      // Skip failed paths
    }
  }
  return pages;
}

/**
 * Extract visible text from HTML (naive strip).
 */
function extractText(html: string): string {
  const withoutScript = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
  const withoutStyle = withoutScript.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "");
  const text = withoutStyle
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.slice(0, 50_000);
}

/**
 * Call LLM to structure the extracted content. Uses OPENAI_API_KEY from env.
 */
async function extractWithLLM(
  combinedText: string,
  sourceUrls: string[]
): Promise<EnrichmentResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return {
      summary: "Enrichment requires OPENAI_API_KEY to be set.",
      bulletPoints: [],
      keywords: [],
      signals: [],
      sources: sourceUrls.map((url) => ({ url, fetchedAt: new Date().toISOString() })),
    };
  }

  const prompt = `You are analyzing public company website content. Extract structured information. Reply with valid JSON only, no markdown.

Content (excerpt):
${combinedText.slice(0, 30_000)}

Return a JSON object with exactly these keys:
- summary: 1-2 sentence summary of what the company does
- bulletPoints: array of 3-6 bullet points describing what the company does
- keywords: array of 5-10 relevant keywords
- signals: array of 2-4 derived signals (e.g. "Careers page exists", "Blog exists", "Recent product updates", "Enterprise focus")
- sources: array of objects with "url" and "fetchedAt" (ISO timestamp), use these: ${JSON.stringify(sourceUrls)}

Output only the JSON object.`;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI API error: ${res.status} ${err}`);
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("Empty LLM response");

  let parsed: unknown;
  try {
    const jsonStr = content.replace(/^```json\s*/i, "").replace(/\s*```$/i, "").trim();
    parsed = JSON.parse(jsonStr);
  } catch {
    throw new Error("LLM did not return valid JSON");
  }

  const p = parsed as Record<string, unknown>;
  const sourcesWithTime = (sourceUrls as string[]).map((url) => ({
    url,
    fetchedAt: new Date().toISOString(),
  }));

  return {
    summary: typeof p.summary === "string" ? p.summary : "No summary available.",
    bulletPoints: Array.isArray(p.bulletPoints) ? p.bulletPoints.filter((x): x is string => typeof x === "string") : [],
    keywords: Array.isArray(p.keywords) ? p.keywords.filter((x): x is string => typeof x === "string") : [],
    signals: Array.isArray(p.signals) ? p.signals.filter((x): x is string => typeof x === "string") : [],
    sources: Array.isArray(p.sources) && p.sources.length > 0
      ? (p.sources as { url: string; fetchedAt: string }[])
      : sourcesWithTime,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const url = typeof body?.url === "string" ? body.url.trim() : "";
    if (!url) {
      return NextResponse.json({ error: "Missing or invalid url" }, { status: 400 });
    }

    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return NextResponse.json({ error: "URL must be http or https" }, { status: 400 });
    }

    const cacheKey = normalizeUrl(url);
    const cached = enrichmentCache.get(cacheKey);
    if (cached && isCacheValid(cached)) {
      return NextResponse.json(cached.result);
    }

    const pages = await gatherPages(url);
    if (pages.length === 0) {
      return NextResponse.json(
        { error: "Could not fetch any public content from the URL" },
        { status: 422 }
      );
    }

    const combinedText = pages.map((p) => `[Source: ${p.url}]\n${extractText(p.html)}`).join("\n\n");
    const sourceUrls = pages.map((p) => p.url);

    const result = await extractWithLLM(combinedText, sourceUrls);

    enrichmentCache.set(cacheKey, { result, cachedAt: Date.now() });

    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Enrichment failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
