export type CategoryId = "tech" | "finance" | "world";

export type RitualPhaseId = "inbox" | "deep" | "grounding";

export type ViewMode = "briefing" | "stream";

export type FilterTab = "all" | CategoryId | "saved";

export interface SourceConfig {
  id: string;
  name: string;
  shortName: string;
  category: CategoryId;
  ritualPhase: RitualPhaseId;
  url: string;
  siteUrl: string;
  /** Light-mode distinctive outlet text color */
  colorLight: string;
  /** Light-mode distinctive outlet subtle pill background */
  bgLight: string;
  /** Dark-mode distinctive outlet text color */
  colorDark: string;
  /** Dark-mode distinctive outlet subtle pill background */
  bgDark: string;
  description: string;
  /** Weight used for ranking in the morning briefing (higher = stronger signal). */
  weight: number;
  /** Direct XML RSS URL for OPML export (if different from fetch url). */
  opmlUrl?: string;
  /** Optional parser hint. */
  kind: "rss" | "hn";
  /** Display badge for read-time / cadence. */
  cadence: string;
}

export interface Story {
  id: string;
  sourceId: string;
  sourceName: string;
  sourceShort: string;
  category: CategoryId;
  ritualPhase: RitualPhaseId;
  title: string;
  url: string;
  summary: string;
  publishedAt: string; // ISO string
  readTimeMin: number;
  signalScore: number;
  /** Optional Hacker News extras */
  points?: number;
  commentCount?: number;
  commentsUrl?: string;
  author?: string;
  /** Clean hostname extracted from article URL */
  domain: string;
}

export interface SourceHealth {
  id: string;
  name: string;
  shortName: string;
  category: CategoryId;
  ok: boolean;
  count: number;
  latencyMs: number;
  error?: string;
}

export interface FeedsResponse {
  stories: Story[];
  totalAvailable: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  nextCursor: number | null;
  fetchedAt: string;
  cached: boolean;
  sourceHealth: SourceHealth[];
  categoryCounts: Record<CategoryId | "all", number>;
}
