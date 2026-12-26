import { XMLParser } from "fast-xml-parser";
import { SOURCES } from "./sources";
import type { CategoryId, FeedsResponse, RitualPhaseId, SourceConfig, SourceHealth, Story } from "./types";

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const FETCH_TIMEOUT_MS = 9000;

interface CacheEntry {
  stories: Story[];
  sourceHealth: SourceHealth[];
  hnIds: number[];
  fetchedAt: number;
}

let feedCache: CacheEntry | null = null;

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
  parseTagValue: false,
});

function decodeEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function stripHtml(raw: unknown): string {
  if (!raw) return "";
  const str = typeof raw === "string" ? raw : String(raw);
  const decoded = decodeEntities(str);
  return decoded
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractDomain(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function estimateReadMinutes(title: string, summary: string, sourceId: string): number {
  if (sourceId === "finshots") return 3;
  if (sourceId === "money-stuff") return 6;
  if (sourceId === "indian-express") return 4;
  if (sourceId === "the-batch") return 5;
  const words = `${title} ${summary}`.split(/\s+/).filter(Boolean).length;
  if (words > 90) return 4;
  if (words > 45) return 3;
  return 2;
}

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/\s*[-–|]\s*(reuters|associated press|ap news|mint|livemint|the hindu|indian express|business standard|bloomberg|finshots|tldr|deeplearning\.ai).*$/i, "")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanGoogleNewsTitle(title: string): string {
  return title
    .replace(/\s+-\s+(Reuters|Associated Press|AP News|Bloomberg|Bloomberg\.com|Finshots|TLDR|TLDR AI|DeepLearning\.AI|AlphaSignal|mint|Livemint|The Indian Express|The Hindu|Business Standard)$/i, "")
    .trim();
}

function computeSignalScore(
  source: SourceConfig,
  publishedMs: number,
  points?: number,
  commentCount?: number
): number {
  const ageHours = Math.max(0.25, (Date.now() - publishedMs) / (1000 * 60 * 60));
  const freshness = 100 / Math.pow(ageHours + 2.5, 0.52);
  // Modest HN boost so strong discussions rise without drowning every other outlet
  const hnBoost =
    typeof points === "number"
      ? Math.min(14, Math.log10(points + 10) * 4.5) + Math.min(6, Math.log10((commentCount ?? 0) + 5) * 2)
      : 0;
  return Math.round((freshness * source.weight + hnBoost) * 10) / 10;
}

/**
 * Interleaves stories so Hacker News leads prominently (~40% of slots) while
 * Quant/Markets, World/India, and AI newsletters appear immediately on page 1.
 */
function balanceAllStories(stories: Story[]): Story[] {
  const hn = stories.filter((s) => s.sourceId === "hn");
  const techOther = interleaveBySource(
    stories.filter((s) => s.category === "tech" && s.sourceId !== "hn")
  );
  const finance = interleaveBySource(stories.filter((s) => s.category === "finance"));
  const world = interleaveBySource(stories.filter((s) => s.category === "world"));

  // Repeating 9-slot rhythm: HN, Finance, HN, World, Tech-Other, HN, Finance, World, HN
  // (~44% HN, ~22% Finance, ~22% World, ~11% AI/TLDR newsletters)
  const buckets: Story[][] = [hn, finance, techOther, world];
  const pattern = [0, 1, 0, 3, 2, 0, 1, 3, 0];
  const idx = [0, 0, 0, 0];
  const out: Story[] = [];
  const total = stories.length;

  let safety = 0;
  while (out.length < total && safety < total * 4) {
    const slot = pattern[safety % pattern.length];
    safety++;
    if (idx[slot] < buckets[slot].length) {
      out.push(buckets[slot][idx[slot]++]);
    } else {
      // Fallback to whichever bucket still has items (preferring HN first)
      for (const fallback of [0, 1, 3, 2]) {
        if (idx[fallback] < buckets[fallback].length) {
          out.push(buckets[fallback][idx[fallback]++]);
          break;
        }
      }
    }
  }
  return out;
}

function interleaveBySource(stories: Story[]): Story[] {
  const bySource = new Map<string, Story[]>();
  for (const s of stories) {
    const arr = bySource.get(s.sourceId);
    if (arr) arr.push(s);
    else bySource.set(s.sourceId, [s]);
  }
  const queues = Array.from(bySource.values());
  const out: Story[] = [];
  let round = 0;
  let added = true;
  while (added) {
    added = false;
    for (const q of queues) {
      if (round < q.length) {
        out.push(q[round]);
        added = true;
      }
    }
    round++;
  }
  return out;
}

function asArray<T>(val: T | T[] | undefined | null): T[] {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function safeId(sourceId: string, url: string, title: string): string {
  const raw = `${sourceId}:${url || title}`;
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${sourceId}-${(hash >>> 0).toString(36)}`;
}

async function fetchWithTimeout(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; MorningSignal/1.0; +https://news.ycombinator.com)",
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, application/json",
      },
      next: { revalidate: 0 },
    });
  } finally {
    clearTimeout(timer);
  }
}

interface HnItemRaw {
  id: number;
  title?: string;
  url?: string;
  text?: string;
  by?: string;
  score?: number;
  descendants?: number;
  time?: number;
  dead?: boolean;
  deleted?: boolean;
}

async function fetchHnStoryDetails(ids: number[], source: SourceConfig): Promise<Story[]> {
  const results = await Promise.allSettled(
    ids.map(async (id) => {
      const res = await fetchWithTimeout(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, 6500);
      if (!res.ok) return null;
      return (await res.json()) as HnItemRaw;
    })
  );

  const stories: Story[] = [];
  for (const r of results) {
    if (r.status !== "fulfilled" || !r.value) continue;
    const item = r.value;
    if (item.dead || item.deleted || !item.title) continue;
    const commentsUrl = `https://news.ycombinator.com/item?id=${item.id}`;
    const url = item.url || commentsUrl;
    const publishedMs = item.time ? item.time * 1000 : Date.now();
    const summary = item.text ? stripHtml(item.text).slice(0, 320) : "";
    stories.push({
      id: `hn-${item.id}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      category: source.category,
      ritualPhase: source.ritualPhase,
      title: stripHtml(item.title),
      url,
      summary:
        summary ||
        `Discussion on Hacker News${item.score ? ` with ${item.score} points` : ""}${
          item.descendants ? ` and ${item.descendants} comments` : ""
        }.`,
      publishedAt: new Date(publishedMs).toISOString(),
      readTimeMin: estimateReadMinutes(item.title, summary, source.id),
      signalScore: computeSignalScore(source, publishedMs, item.score, item.descendants),
      points: item.score,
      commentCount: item.descendants ?? 0,
      commentsUrl,
      author: item.by,
      domain: extractDomain(url),
    });
  }
  return stories;
}

async function fetchRssSource(source: SourceConfig, maxItems = 18): Promise<{
  stories: Story[];
  health: SourceHealth;
}> {
  const start = Date.now();
  try {
    const res = await fetchWithTimeout(source.url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const xml = await res.text();
    const parsed = xmlParser.parse(xml);

    // Handle both RSS 2.0 (rss.channel.item) and Atom (feed.entry)
    const rssItems = asArray(parsed?.rss?.channel?.item);
    const atomItems = asArray(parsed?.feed?.entry);
    const rawItems = rssItems.length > 0 ? rssItems : atomItems;

    const stories: Story[] = [];
    for (const item of rawItems.slice(0, maxItems)) {
      const rawTitle =
        typeof item.title === "object" ? item.title?.["#text"] ?? "" : item.title ?? "";
      const title = cleanGoogleNewsTitle(stripHtml(rawTitle));
      if (!title) continue;

      let link = "";
      if (typeof item.link === "string") {
        link = item.link.trim();
      } else if (Array.isArray(item.link)) {
        const alt = item.link.find((l: Record<string, string>) => l?.["@_rel"] === "alternate") ?? item.link[0];
        link = alt?.["@_href"] ?? "";
      } else if (typeof item.link === "object" && item.link) {
        link = item.link["@_href"] ?? item.link["#text"] ?? "";
      }
      if (!link) continue;

      const rawSummary =
        item.description ?? item["content:encoded"] ?? item.summary ?? item.content ?? "";
      const summaryText = stripHtml(typeof rawSummary === "object" ? rawSummary?.["#text"] : rawSummary);

      // Google News RSS descriptions often just repeat the title + source name; tidy that.
      const cleanedSummary =
        summaryText.toLowerCase().startsWith(title.toLowerCase().slice(0, 32)) && summaryText.length < title.length + 45
          ? `Latest ${source.name} dispatch. Open the story to read the full reporting.`
          : summaryText.slice(0, 340);

      const dateStr = item.pubDate ?? item.published ?? item.updated ?? item["dc:date"];
      const parsedDate = dateStr ? Date.parse(String(dateStr)) : NaN;
      const publishedMs = Number.isNaN(parsedDate) ? Date.now() : parsedDate;

      stories.push({
        id: safeId(source.id, link, title),
        sourceId: source.id,
        sourceName: source.name,
        sourceShort: source.shortName,
        category: source.category,
        ritualPhase: source.ritualPhase,
        title,
        url: link,
        summary: cleanedSummary,
        publishedAt: new Date(publishedMs).toISOString(),
        readTimeMin: estimateReadMinutes(title, cleanedSummary, source.id),
        signalScore: computeSignalScore(source, publishedMs),
        domain: extractDomain(link),
      });
    }

    return {
      stories,
      health: {
        id: source.id,
        name: source.name,
        shortName: source.shortName,
        category: source.category,
        ok: true,
        count: stories.length,
        latencyMs: Date.now() - start,
      },
    };
  } catch (err) {
    return {
      stories: [],
      health: {
        id: source.id,
        name: source.name,
        shortName: source.shortName,
        category: source.category,
        ok: false,
        count: 0,
        latencyMs: Date.now() - start,
        error: err instanceof Error ? err.message : "Failed to fetch",
      },
    };
  }
}

async function fetchHnSource(source: SourceConfig): Promise<{
  stories: Story[];
  hnIds: number[];
  health: SourceHealth;
}> {
  const start = Date.now();
  try {
    const res = await fetchWithTimeout(source.url, 7000);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ids = (await res.json()) as number[];
    const topSlice = ids.slice(0, 28);
    const stories = await fetchHnStoryDetails(topSlice, source);
    return {
      stories,
      hnIds: ids,
      health: {
        id: source.id,
        name: source.name,
        shortName: source.shortName,
        category: source.category,
        ok: true,
        count: stories.length,
        latencyMs: Date.now() - start,
      },
    };
  } catch (err) {
    return {
      stories: [],
      hnIds: [],
      health: {
        id: source.id,
        name: source.name,
        shortName: source.shortName,
        category: source.category,
        ok: false,
        count: 0,
        latencyMs: Date.now() - start,
        error: err instanceof Error ? err.message : "Failed to fetch",
      },
    };
  }
}

function deduplicateAndSort(stories: Story[]): Story[] {
  const seen = new Set<string>();
  const unique: Story[] = [];
  for (const s of stories) {
    const key = normalizeTitle(s.title).slice(0, 68);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(s);
  }
  return unique.sort((a, b) => b.signalScore - a.signalScore);
}

export async function loadAllFeeds(forceRefresh = false): Promise<{ entry: CacheEntry; cached: boolean }> {
  const now = Date.now();
  if (!forceRefresh && feedCache && now - feedCache.fetchedAt < CACHE_TTL_MS) {
    return { entry: feedCache, cached: true };
  }

  const hnSource = SOURCES.find((s) => s.kind === "hn")!;
  const rssSources = SOURCES.filter((s) => s.kind === "rss");

  const [hnResult, rssResults] = await Promise.all([
    fetchHnSource(hnSource),
    Promise.all(rssSources.map((src) => fetchRssSource(src, 18))),
  ]);

  const combined = [...hnResult.stories, ...rssResults.flatMap((r) => r.stories)];
  const stories = deduplicateAndSort(combined);
  const sourceHealth = [hnResult.health, ...rssResults.map((r) => r.health)];

  const entry: CacheEntry = {
    stories,
    sourceHealth,
    hnIds: hnResult.hnIds,
    fetchedAt: now,
  };

  feedCache = entry;
  return { entry, cached: false };
}

export interface QueryOptions {
  category?: CategoryId | "all";
  phase?: RitualPhaseId | "all";
  sourceId?: string;
  query?: string;
  offset?: number;
  limit?: number;
  refresh?: boolean;
  mutedSources?: string[];
  fetchMoreDepth?: boolean;
}

export async function queryFeeds(opts: QueryOptions): Promise<FeedsResponse> {
  const { entry, cached } = await loadAllFeeds(Boolean(opts.refresh));
  const category = opts.category ?? "all";
  const phase = opts.phase ?? "all";
  const offset = Math.max(0, opts.offset ?? 0);
  const limit = Math.min(40, Math.max(6, opts.limit ?? 18));
  const muted = new Set(opts.mutedSources ?? []);

  // Category counts (respecting muted sources and active phase filter)
  const visibleBase = entry.stories.filter(
    (s) => !muted.has(s.sourceId) && (phase === "all" || s.ritualPhase === phase)
  );
  const categoryCounts: Record<CategoryId | "all", number> = {
    all: visibleBase.length,
    tech: visibleBase.filter((s) => s.category === "tech").length,
    finance: visibleBase.filter((s) => s.category === "finance").length,
    world: visibleBase.filter((s) => s.category === "world").length,
  };

  let filtered = visibleBase;
  if (category !== "all") {
    filtered = filtered.filter((s) => s.category === category);
  }
  if (opts.sourceId) {
    filtered = filtered.filter((s) => s.sourceId === opts.sourceId);
  }
  if (opts.query && opts.query.trim()) {
    const q = opts.query.trim().toLowerCase();
    filtered = filtered.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.sourceName.toLowerCase().includes(q) ||
        s.domain.toLowerCase().includes(q)
    );
  }

  // Balance outlets so Hacker News leads prominently without hiding other outlets
  if (!opts.sourceId && !opts.query?.trim()) {
    if (category === "all" && phase === "all") {
      filtered = balanceAllStories(filtered);
    } else if (category === "tech" && phase === "all") {
      const hn = filtered.filter((s) => s.sourceId === "hn");
      const rest = interleaveBySource(filtered.filter((s) => s.sourceId !== "hn"));
      const merged: Story[] = [];
      let hi = 0;
      let ri = 0;
      while (hi < hn.length || ri < rest.length) {
        if (hi < hn.length) merged.push(hn[hi++]);
        if (hi < hn.length) merged.push(hn[hi++]);
        if (ri < rest.length) merged.push(rest[ri++]);
      }
      filtered = merged;
    } else {
      filtered = interleaveBySource(filtered);
    }
  }

  let slice = filtered.slice(offset, offset + limit);

  // If the user clicks "Fetch More" past the cached pool on Tech/All/HN, pull fresh deeper HN stories!
  let extraPoolSize = 0;
  const canDeepFetchHn =
    (category === "all" || category === "tech") &&
    (!opts.sourceId || opts.sourceId === "hn") &&
    !muted.has("hn") &&
    !opts.query?.trim() &&
    entry.hnIds.length > 28;

  if (canDeepFetchHn) {
    extraPoolSize = Math.min(120, entry.hnIds.length - 28);
  }

  if (slice.length < limit && canDeepFetchHn && opts.fetchMoreDepth) {
    const hnSource = SOURCES.find((s) => s.id === "hn")!;
    const alreadyHnIds = new Set(entry.stories.filter((s) => s.sourceId === "hn").map((s) => s.id));
    const remainingIds = entry.hnIds.filter((id) => !alreadyHnIds.has(`hn-${id}`));
    const needed = Math.min(20, Math.max(limit - slice.length, 12));
    const nextBatchIds = remainingIds.slice(0, needed);

    if (nextBatchIds.length > 0) {
      const moreHn = await fetchHnStoryDetails(nextBatchIds, hnSource);
      if (moreHn.length > 0) {
        entry.stories = deduplicateAndSort([...entry.stories, ...moreHn]);
        slice = [...slice, ...moreHn].slice(0, limit);
      }
    }
  }

  const totalAvailable = filtered.length + extraPoolSize;
  const hasMore = offset + slice.length < totalAvailable;

  return {
    stories: slice,
    totalAvailable,
    offset,
    limit,
    hasMore,
    nextCursor: hasMore ? offset + slice.length : null,
    fetchedAt: new Date(entry.fetchedAt).toISOString(),
    cached,
    sourceHealth: entry.sourceHealth,
    categoryCounts,
  };
}
