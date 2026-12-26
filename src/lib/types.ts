export type CategoryId =
  | "tech"
  | "systems"
  | "science"
  | "finance"
  | "startups"
  | "crypto"
  | "world"
  | "india"
  | "climate"
  | "design";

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
  colorLight: string;
  bgLight: string;
  colorDark: string;
  bgDark: string;
  description: string;
  weight: number;
  opmlUrl?: string;
  kind: "rss" | "hn";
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
  publishedAt: string;
  readTimeMin: number;
  signalScore: number;
  points?: number;
  commentCount?: number;
  commentsUrl?: string;
  author?: string;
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
  categoryCounts: Record<string, number>;
}
