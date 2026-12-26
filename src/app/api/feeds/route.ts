import { NextRequest, NextResponse } from "next/server";
import { queryFeeds } from "@/lib/rss";
import { DEFAULT_TOPICS, VALID_CATEGORY_IDS } from "@/lib/sources";
import type { CategoryId, RitualPhaseId } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const rawTopics = searchParams.get("topics") ?? "";
  const parsedTopics = rawTopics
    .split(",")
    .map((t) => t.trim() as CategoryId)
    .filter((t) => VALID_CATEGORY_IDS.has(t));
  const topics: CategoryId[] = parsedTopics.length > 0 ? parsedTopics : DEFAULT_TOPICS;

  const rawCat = searchParams.get("category") ?? "all";
  const category: CategoryId | "all" =
    rawCat !== "all" && VALID_CATEGORY_IDS.has(rawCat as CategoryId)
      ? (rawCat as CategoryId)
      : "all";

  const rawPhase = searchParams.get("phase") ?? "all";
  const phase: RitualPhaseId | "all" =
    rawPhase === "inbox" || rawPhase === "deep" || rawPhase === "grounding" ? rawPhase : "all";

  const offset = Number(searchParams.get("offset") ?? "0") || 0;
  const limit = Number(searchParams.get("limit") ?? "18") || 18;
  const sourceId = searchParams.get("source") || undefined;
  const query = searchParams.get("q") || undefined;
  const refresh = searchParams.get("refresh") === "1";
  const fetchMoreDepth = searchParams.get("deep") === "1";
  const mutedParam = searchParams.get("muted") ?? "";
  const mutedSources = mutedParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  try {
    const data = await queryFeeds({
      topics,
      category,
      phase,
      sourceId,
      query,
      offset,
      limit,
      refresh,
      mutedSources,
      fetchMoreDepth,
    });
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load feeds" },
      { status: 500 }
    );
  }
}
