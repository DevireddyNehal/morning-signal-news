"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  Bookmark,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { CATEGORY_META, getOutletBadgeStyle, RITUAL_PHASES, SOURCES } from "@/lib/sources";
import type {
  CategoryId,
  FeedsResponse,
  FilterTab,
  RitualPhaseId,
  SourceHealth,
  Story,
  ViewMode,
} from "@/lib/types";
import { ExportModal } from "./ExportModal";
import { Masthead } from "./Masthead";
import { ReaderDrawer } from "./ReaderDrawer";
import { RitualBar } from "./RitualBar";
import { StoryCard } from "./StoryCard";

const STORAGE_SAVED = "morning-signal-saved-v1";
const STORAGE_READ = "morning-signal-read-v1";
const STORAGE_MUTED = "morning-signal-muted-v1";
const PAGE_SIZE = 18;

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "Late Night Wire";
  if (h < 12) return "Good Morning";
  if (h < 17) return "Afternoon Check-in";
  return "Evening Recap";
}

function getEditionDate(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function MorningSignalApp() {
  const [stories, setStories] = useState<Story[]>([]);
  const [sourceHealth, setSourceHealth] = useState<SourceHealth[]>([]);
  const [categoryCounts, setCategoryCounts] = useState<Record<CategoryId | "all", number>>({
    all: 0,
    tech: 0,
    finance: 0,
    world: 0,
  });
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [totalAvailable, setTotalAvailable] = useState(0);

  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [activePhase, setActivePhase] = useState<RitualPhaseId | "all">("all");
  const [activeSource, setActiveSource] = useState<string>("");
  const [viewMode, setViewMode] = useState<ViewMode>("briefing");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState(false);
  const [savedStories, setSavedStories] = useState<Story[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [mutedSources, setMutedSources] = useState<string[]>([]);

  const [openStory, setOpenStory] = useState<Story | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [controlsOpen, setControlsOpen] = useState(false);

  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const [editionDate, setEditionDate] = useState("Morning Edition");
  const [greeting, setGreeting] = useState("Good Morning");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Hydrate client-only state safely
  useEffect(() => {
    setEditionDate(getEditionDate());
    setGreeting(getGreeting());
    setDarkMode(document.documentElement.classList.contains("dark"));

    try {
      const savedRaw = localStorage.getItem(STORAGE_SAVED);
      if (savedRaw) setSavedStories(JSON.parse(savedRaw));
      const readRaw = localStorage.getItem(STORAGE_READ);
      if (readRaw) setReadIds(JSON.parse(readRaw));
      const mutedRaw = localStorage.getItem(STORAGE_MUTED);
      if (mutedRaw) setMutedSources(JSON.parse(mutedRaw));
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // 10-minute reading timer
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev >= 600) {
          setTimerRunning(false);
          return 600;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const fetchFeeds = useCallback(
    async ({
      offset = 0,
      append = false,
      refresh = false,
      deep = false,
    }: {
      offset?: number;
      append?: boolean;
      refresh?: boolean;
      deep?: boolean;
    }) => {
      if (activeTab === "saved") return;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const params = new URLSearchParams();
        params.set("category", activeTab);
        params.set("phase", activePhase);
        params.set("offset", String(offset));
        params.set("limit", String(PAGE_SIZE));
        if (activeSource) params.set("source", activeSource);
        if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
        if (refresh) params.set("refresh", "1");
        if (deep) params.set("deep", "1");
        if (mutedSources.length > 0) params.set("muted", mutedSources.join(","));

        const res = await fetch(`/api/feeds?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as FeedsResponse;

        setStories((prev) => {
          if (!append) return data.stories;
          const seen = new Set(prev.map((s) => s.id));
          const uniqueNew = data.stories.filter((s) => !seen.has(s.id));
          return [...prev, ...uniqueNew];
        });
        setSourceHealth(data.sourceHealth);
        setCategoryCounts(data.categoryCounts);
        setFetchedAt(data.fetchedAt);
        setHasMore(data.hasMore);
        setTotalAvailable(data.totalAvailable);
        if (!append) setSelectedIndex(-1);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load feeds right now.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeTab, activePhase, activeSource, debouncedQuery, mutedSources]
  );

  // Trigger fetch on filter changes
  useEffect(() => {
    if (activeTab !== "saved") {
      fetchFeeds({ offset: 0, append: false, refresh: false });
    }
  }, [activeTab, activePhase, activeSource, debouncedQuery, mutedSources, fetchFeeds]);

  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const savedSet = useMemo(() => new Set(savedStories.map((s) => s.id)), [savedStories]);

  const toggleTheme = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem("morning-signal-theme", next ? "dark" : "light");
      } catch {}
      return next;
    });
  }, []);

  const toggleSave = useCallback((story: Story) => {
    setSavedStories((prev) => {
      const exists = prev.some((s) => s.id === story.id);
      const next = exists ? prev.filter((s) => s.id !== story.id) : [story, ...prev];
      try {
        localStorage.setItem(STORAGE_SAVED, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const markRead = useCallback((id: string) => {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [id, ...prev].slice(0, 400);
      try {
        localStorage.setItem(STORAGE_READ, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const toggleRead = useCallback((story: Story) => {
    setReadIds((prev) => {
      const exists = prev.includes(story.id);
      const next = exists ? prev.filter((i) => i !== story.id) : [story.id, ...prev].slice(0, 400);
      try {
        localStorage.setItem(STORAGE_READ, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const toggleMuteSource = useCallback((sourceId: string) => {
    setMutedSources((prev) => {
      const exists = prev.includes(sourceId);
      const next = exists ? prev.filter((id) => id !== sourceId) : [...prev, sourceId];
      try {
        localStorage.setItem(STORAGE_MUTED, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const handleOpenStory = useCallback(
    (story: Story) => {
      setOpenStory(story);
      markRead(story.id);
    },
    [markRead]
  );

  // Visible stories (server filters phase/category/source/search for live feeds; filter locally for Saved)
  const displayedStories = useMemo(() => {
    if (activeTab !== "saved") return stories;
    return savedStories.filter((s) => {
      if (activePhase !== "all" && s.ritualPhase !== activePhase) return false;
      if (debouncedQuery.trim()) {
        const q = debouncedQuery.trim().toLowerCase();
        return (
          s.title.toLowerCase().includes(q) ||
          s.sourceName.toLowerCase().includes(q) ||
          s.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeTab, savedStories, stories, activePhase, debouncedQuery]);

  // Keyboard shortcuts (j/k navigate, Enter open, s save, r refresh, / search, m fetch more)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || controlsOpen) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (e.key === "r" || e.key === "R") {
        if (!e.metaKey && !e.ctrlKey) {
          fetchFeeds({ offset: 0, append: false, refresh: true });
        }
        return;
      }
      if (e.key === "j") {
        setSelectedIndex((prev) => Math.min(displayedStories.length - 1, prev + 1));
        return;
      }
      if (e.key === "k") {
        setSelectedIndex((prev) => Math.max(0, prev - 1));
        return;
      }
      if (e.key === "Enter" && selectedIndex >= 0 && displayedStories[selectedIndex]) {
        handleOpenStory(displayedStories[selectedIndex]);
        return;
      }
      if ((e.key === "s" || e.key === "S") && !e.metaKey && !e.ctrlKey) {
        if (openStory) {
          toggleSave(openStory);
        } else if (selectedIndex >= 0 && displayedStories[selectedIndex]) {
          toggleSave(displayedStories[selectedIndex]);
        }
        return;
      }
      if ((e.key === "m" || e.key === "M") && hasMore && !loadingMore && activeTab !== "saved") {
        fetchFeeds({ offset: stories.length, append: true, deep: true });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    controlsOpen,
    displayedStories,
    selectedIndex,
    openStory,
    hasMore,
    loadingMore,
    activeTab,
    stories.length,
    fetchFeeds,
    handleOpenStory,
    toggleSave,
  ]);

  const healthyCount = sourceHealth.filter((h) => h.ok).length;
  const activeSourceOptions = useMemo(
    () =>
      SOURCES.filter(
        (s) =>
          !mutedSources.includes(s.id) &&
          (activeTab === "all" || activeTab === "saved" || s.category === activeTab)
      ),
    [activeTab, mutedSources]
  );

  // Split for Broadsheet Edition layout
  const showBroadsheetLayout =
    viewMode === "briefing" &&
    activeTab !== "saved" &&
    activePhase === "all" &&
    !activeSource &&
    !debouncedQuery.trim() &&
    displayedStories.length >= 4;

  const leadStory = showBroadsheetLayout ? displayedStories[0] : null;
  const secondaryStories = showBroadsheetLayout ? displayedStories.slice(1, 7) : [];
  const remainingStories = showBroadsheetLayout ? displayedStories.slice(7) : displayedStories;

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "all", label: "All Topics", count: categoryCounts.all },
    { id: "tech", label: "Tech & AI", count: categoryCounts.tech },
    { id: "finance", label: "Quant & Markets", count: categoryCounts.finance },
    { id: "world", label: "World & India", count: categoryCounts.world },
    { id: "saved", label: "Saved", count: savedStories.length },
  ];

  const activePhaseMeta =
    activePhase === "all" ? null : RITUAL_PHASES.find((p) => p.id === activePhase) ?? null;

  return (
    <div className="flex min-h-screen flex-col">
      <Masthead
        editionDate={editionDate}
        greeting={greeting}
        healthyCount={healthyCount}
        totalSources={sourceHealth.length || SOURCES.length}
        fetchedAt={fetchedAt}
        loading={loading}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onRefresh={() => fetchFeeds({ offset: 0, append: false, refresh: true })}
        onOpenControls={() => setControlsOpen(true)}
      />

      <RitualBar
        activePhase={activePhase}
        onSelectPhase={setActivePhase}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        timerSeconds={timerSeconds}
        timerRunning={timerRunning}
        onToggleTimer={() => setTimerRunning((r) => !r)}
        onResetTimer={() => {
          setTimerRunning(false);
          setTimerSeconds(0);
        }}
        readCount={readIds.length}
      />

      {/* Sticky Category & Search Strip */}
      <nav
        aria-label="News sections"
        className="sticky top-0 z-30 border-b border-[var(--rule)] bg-[var(--paper)]/95 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setActiveSource("");
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--ink)] text-[var(--paper)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--paper-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {tab.id === "saved" && <Bookmark className="h-3 w-3" />}
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? "opacity-75" : "text-[var(--ink-tertiary)]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative flex items-center sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--ink-tertiary)]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter headlines… (/)"
              className="w-full rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)] py-1.5 pl-8 pr-7 text-xs text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--rule-strong)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2 text-[var(--ink-tertiary)] hover:text-[var(--ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Source filter chips */}
        {activeTab !== "saved" && (
          <div className="border-t border-[var(--rule)]/60">
            <div className="mx-auto flex max-w-6xl items-center gap-1.5 overflow-x-auto no-scrollbar px-4 py-2 sm:px-6 lg:px-8">
              <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink-tertiary)] mr-1">
                Source:
              </span>
              <button
                type="button"
                onClick={() => setActiveSource("")}
                className={`shrink-0 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeSource === ""
                    ? "bg-[var(--paper-muted)] text-[var(--ink)]"
                    : "text-[var(--ink-tertiary)] hover:text-[var(--ink)]"
                }`}
              >
                All
              </button>
              {activeSourceOptions.map((src) => {
                const isSelected = activeSource === src.id;
                const badge = getOutletBadgeStyle(src.id, darkMode);
                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => setActiveSource(isSelected ? "" : src.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                      isSelected ? "" : "text-[var(--ink-secondary)] hover:bg-[var(--paper-muted)]/60 hover:text-[var(--ink)]"
                    }`}
                    style={isSelected ? badge : undefined}
                  >
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: badge.color }}
                    />
                    <span>{src.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {error && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-sm border border-red-400/50 bg-red-500/10 px-4 py-3 text-xs text-[var(--ink)]">
            <span>Unable to reach the aggregator: {error}</span>
            <button
              type="button"
              onClick={() => fetchFeeds({ offset: 0, append: false, refresh: true })}
              className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Skeleton Loading */}
        {loading && activeTab !== "saved" && (
          <div className="space-y-6 animate-pulse">
            <div className="border-b-2 border-[var(--rule)] pb-6">
              <div className="h-4 w-32 rounded-sm bg-[var(--paper-muted)]" />
              <div className="mt-3 h-9 w-4/5 rounded-sm bg-[var(--paper-muted)]" />
              <div className="mt-2 h-4 w-3/5 rounded-sm bg-[var(--paper-muted)]" />
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="space-y-2 border-b border-[var(--rule)] pb-4">
                  <div className="h-3 w-24 rounded-sm bg-[var(--paper-muted)]" />
                  <div className="h-5 w-full rounded-sm bg-[var(--paper-muted)]" />
                  <div className="h-5 w-4/5 rounded-sm bg-[var(--paper-muted)]" />
                  <div className="h-3 w-2/3 rounded-sm bg-[var(--paper-muted)]" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && displayedStories.length === 0 && (
          <div className="rounded-sm border border-dashed border-[var(--rule)] bg-[var(--paper-elevated)] px-6 py-14 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-[var(--ink-tertiary)]" />
            <h3 className="mt-3 font-serif text-xl font-semibold text-[var(--ink)]">
              {activeTab === "saved" ? "No saved stories yet" : "Nothing matches these filters"}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--ink-secondary)]">
              {activeTab === "saved"
                ? "Bookmark deep dives during your morning scan (click Save or press S) to keep them here for later."
                : "Try clearing your search query, switching ritual phase, or re-enabling muted wires."}
            </p>
            {(activePhase !== "all" || activeSource || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setActivePhase("all");
                  setActiveSource("");
                  setSearchQuery("");
                }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-sm border border-[var(--rule-strong)] bg-[var(--ink)] px-3.5 py-1.5 text-xs font-medium text-[var(--paper)]"
              >
                Reset filters
              </button>
            )}
          </div>
        )}

        {/* Broadsheet Edition Layout */}
        {!loading && showBroadsheetLayout && leadStory && (
          <div className="animate-reveal space-y-8">
            <StoryCard
              story={leadStory}
              variant="lead"
              darkMode={darkMode}
              isSaved={savedSet.has(leadStory.id)}
              isRead={readSet.has(leadStory.id)}
              isSelected={selectedIndex === 0}
              onOpen={handleOpenStory}
              onToggleSave={toggleSave}
            />

            {/* 3-Column Front Page Grid */}
            <section>
              <div className="mb-3 flex items-center justify-between border-b border-[var(--rule)] pb-2">
                <h2 className="font-mono text-xs uppercase tracking-[0.1em] text-[var(--ink-tertiary)]">
                  Top Signals · Mixed Front Page
                </h2>
                <span className="font-mono text-xs text-[var(--ink-tertiary)]">
                  Hacker News + AI, Markets &amp; World
                </span>
              </div>
              <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2 lg:grid-cols-3">
                {secondaryStories.map((story, idx) => (
                  <StoryCard
                    key={story.id}
                    story={story}
                    variant="column"
                    darkMode={darkMode}
                    isSaved={savedSet.has(story.id)}
                    isRead={readSet.has(story.id)}
                    isSelected={selectedIndex === idx + 1}
                    onOpen={handleOpenStory}
                    onToggleSave={toggleSave}
                  />
                ))}
              </div>
            </section>

            {/* Deeper Feed List */}
            {remainingStories.length > 0 && (
              <section>
                <div className="mb-1 flex items-center justify-between border-b border-[var(--rule-strong)] pb-2">
                  <h2 className="font-mono text-xs uppercase tracking-[0.1em] text-[var(--ink)]">
                    Further Reading
                  </h2>
                  <span className="font-mono text-xs text-[var(--ink-tertiary)] tabular-nums">
                    {displayedStories.length} of {totalAvailable}+ shown
                  </span>
                </div>
                <div>
                  {remainingStories.map((story, idx) => (
                    <StoryCard
                      key={story.id}
                      story={story}
                      variant="row"
                      index={idx + 7}
                      darkMode={darkMode}
                      isSaved={savedSet.has(story.id)}
                      isRead={readSet.has(story.id)}
                      isSelected={selectedIndex === idx + 7}
                      onOpen={handleOpenStory}
                      onToggleSave={toggleSave}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Stream / Filtered Layout */}
        {!loading && !showBroadsheetLayout && displayedStories.length > 0 && (
          <section className="animate-reveal">
            <div className="mb-1 flex items-center justify-between border-b border-[var(--rule-strong)] pb-2">
              <h2 className="font-mono text-xs uppercase tracking-[0.1em] text-[var(--ink)]">
                {activeTab === "saved"
                  ? "Reading List"
                  : activePhaseMeta
                  ? `${activePhaseMeta.label} · ${activePhaseMeta.minutes}m`
                  : activeTab === "all"
                  ? "All Topics"
                  : CATEGORY_META[activeTab].fullLabel}
              </h2>
              <span className="font-mono text-xs text-[var(--ink-tertiary)] tabular-nums">
                {displayedStories.length} stories
              </span>
            </div>
            <div>
              {displayedStories.map((story, idx) => (
                <StoryCard
                  key={story.id}
                  story={story}
                  variant="row"
                  index={idx}
                  darkMode={darkMode}
                  isSaved={savedSet.has(story.id)}
                  isRead={readSet.has(story.id)}
                  isSelected={selectedIndex === idx}
                  onOpen={handleOpenStory}
                  onToggleSave={toggleSave}
                />
              ))}
            </div>
          </section>
        )}

        {/* Fetch More Button (Deep Server Pagination!) */}
        {!loading && activeTab !== "saved" && displayedStories.length > 0 && (
          <div className="mt-10 flex flex-col items-center gap-2 border-t border-[var(--rule)] pt-8">
            {hasMore ? (
              <>
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() =>
                    fetchFeeds({ offset: stories.length, append: true, deep: true })
                  }
                  className="inline-flex items-center gap-2 rounded-sm border border-[var(--rule-strong)] bg-[var(--ink)] px-6 py-2.5 text-xs font-medium tracking-wide text-[var(--paper)] transition-all hover:opacity-90 disabled:opacity-60"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Fetching more dispatches…</span>
                    </>
                  ) : (
                    <>
                      <ArrowDown className="h-3.5 w-3.5" />
                      <span>Fetch more stories</span>
                    </>
                  )}
                </button>
                <p className="font-mono text-[11px] text-[var(--ink-tertiary)] tabular-nums">
                  Showing {stories.length} of {totalAvailable}+ live items · Press M to load more
                </p>
              </>
            ) : (
              <p className="font-mono text-[11px] text-[var(--ink-tertiary)]">
                You&apos;ve reached the end of today&apos;s edition ({stories.length} stories).
              </p>
            )}
          </div>
        )}
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-[var(--rule)] bg-[var(--paper-elevated)]/60 py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 font-mono text-[11px] text-[var(--ink-tertiary)] sm:flex-row sm:px-6 lg:px-8">
          <span>Morning Signal · Server-aggregated RSS &amp; Hacker News API</span>
          <span className="hidden sm:inline">
            Shortcuts: J/K move · Enter open · S save · M more · / search · R refresh
          </span>
        </div>
      </footer>

      {/* Quick-Read Preview Drawer */}
      <ReaderDrawer
        story={openStory}
        darkMode={darkMode}
        isSaved={openStory ? savedSet.has(openStory.id) : false}
        isRead={openStory ? readSet.has(openStory.id) : false}
        onClose={() => setOpenStory(null)}
        onToggleSave={toggleSave}
        onToggleRead={toggleRead}
      />

      {/* Sources, OPML & Obsidian Digest Modal */}
      <ExportModal
        open={controlsOpen}
        darkMode={darkMode}
        onClose={() => setControlsOpen(false)}
        sourceHealth={sourceHealth}
        mutedSources={mutedSources}
        onToggleMute={toggleMuteSource}
        onEnableAllSources={() => {
          setMutedSources([]);
          try {
            localStorage.setItem(STORAGE_MUTED, "[]");
          } catch {}
        }}
        stories={stories}
      />
    </div>
  );
}
