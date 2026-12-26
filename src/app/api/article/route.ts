import { NextRequest, NextResponse } from "next/server";
import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

export const dynamic = "force-dynamic";

export interface ArticleBlock {
  type: "p" | "h2" | "h3" | "blockquote" | "pre" | "li";
  text: string;
}

interface CachedArticle {
  ok: boolean;
  title?: string;
  byline?: string | null;
  siteName?: string | null;
  readTimeMin?: number;
  wordCount?: number;
  blocks?: ArticleBlock[];
  reason?: string;
  cachedAt: number;
}

const CACHE_TTL_MS = 20 * 60 * 1000;
const MAX_CACHE_ENTRIES = 80;
const MAX_HTML_BYTES = 2 * 1024 * 1024; // 2 MB
const FETCH_TIMEOUT_MS = 6500;

const articleCache = new Map<string, CachedArticle>();

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    h === "localhost" ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h.endsWith(".local") ||
    h.endsWith(".internal")
  ) {
    return true;
  }
  // Block private IPv4 ranges
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }
  // Block IPv6 link-local / unique-local
  if (h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80:")) return true;
  return false;
}

function setCache(key: string, value: CachedArticle) {
  if (articleCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = articleCache.keys().next().value;
    if (oldestKey) articleCache.delete(oldestKey);
  }
  articleCache.set(key, value);
}

function extractBlocks(contentHtml: string): ArticleBlock[] {
  const { document } = parseHTML(`<!doctype html><html><body>${contentHtml}</body></html>`);
  const blocks: ArticleBlock[] = [];
  const seen = new Set<string>();

  const nodes = document.querySelectorAll("p, h2, h3, blockquote, pre, li");
  for (const node of nodes) {
    const tag = node.tagName.toLowerCase();
    // Skip paragraphs nested inside blockquotes or list items to avoid duplication
    if (tag === "p" && (node.closest("blockquote") || node.closest("li"))) {
      continue;
    }
    const raw = node.textContent ?? "";
    const text = tag === "pre" ? raw.trim() : raw.replace(/\s+/g, " ").trim();
    if (!text) continue;
    if (tag === "p" && text.length < 24) continue;
    if (seen.has(text)) continue;
    seen.add(text);

    if (tag === "p" || tag === "h2" || tag === "h3" || tag === "blockquote" || tag === "pre" || tag === "li") {
      blocks.push({ type: tag, text });
    }
    if (blocks.length >= 140) break;
  }
  return blocks;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawUrl = searchParams.get("url")?.trim() ?? "";

  if (!rawUrl) {
    return NextResponse.json({ ok: false, reason: "Missing url" }, { status: 400 });
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return NextResponse.json({ ok: false, reason: "Invalid url" }, { status: 400 });
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    return NextResponse.json({ ok: false, reason: "Unsupported protocol" }, { status: 400 });
  }

  if (isBlockedHost(parsedUrl.hostname)) {
    return NextResponse.json({ ok: false, reason: "Host not allowed" }, { status: 403 });
  }

  // Google News RSS wrapper links rarely resolve cleanly server-side; fail fast with zero latency
  if (parsedUrl.hostname.endsWith("news.google.com")) {
    return NextResponse.json({
      ok: false,
      reason: "google-news-wrapper",
    });
  }

  // Hacker News discussion pages aren't articles
  if (parsedUrl.hostname === "news.ycombinator.com") {
    return NextResponse.json({
      ok: false,
      reason: "hn-discussion",
    });
  }

  const cached = articleCache.get(rawUrl);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return NextResponse.json({ ...cached, cached: true });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      const payload: CachedArticle = {
        ok: false,
        reason: `HTTP ${res.status}`,
        cachedAt: Date.now(),
      };
      setCache(rawUrl, payload);
      return NextResponse.json(payload);
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
      return NextResponse.json({ ok: false, reason: "Not an HTML article" });
    }

    const html = (await res.text()).slice(0, MAX_HTML_BYTES);
    const { document } = parseHTML(html);
    const reader = new Readability(document as unknown as Document);
    const article = reader.parse();

    if (!article || !article.content) {
      const payload: CachedArticle = {
        ok: false,
        reason: "Could not extract article text",
        cachedAt: Date.now(),
      };
      setCache(rawUrl, payload);
      return NextResponse.json(payload);
    }

    const blocks = extractBlocks(article.content);
    const wordCount = blocks.reduce((sum, b) => sum + b.text.split(/\s+/).filter(Boolean).length, 0);

    // Reject tiny fragments (usually paywall teasers or bot-check pages)
    if (blocks.length < 2 || wordCount < 60) {
      const payload: CachedArticle = {
        ok: false,
        reason: "Article preview is limited by the publisher",
        cachedAt: Date.now(),
      };
      setCache(rawUrl, payload);
      return NextResponse.json(payload);
    }

    const payload: CachedArticle = {
      ok: true,
      title: article.title?.trim() || undefined,
      byline: article.byline?.trim() || null,
      siteName: article.siteName?.trim() || null,
      wordCount,
      readTimeMin: Math.max(1, Math.round(wordCount / 225)),
      blocks,
      cachedAt: Date.now(),
    };
    setCache(rawUrl, payload);
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json({
      ok: false,
      reason: err instanceof Error && err.name === "AbortError" ? "Timed out" : "Unavailable",
    });
  } finally {
    clearTimeout(timer);
  }
}
