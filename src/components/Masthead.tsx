"use client";

import { Moon, RefreshCw, SlidersHorizontal, Sun } from "lucide-react";

interface MastheadProps {
  editionDate: string;
  greeting: string;
  healthyCount: number;
  totalSources: number;
  fetchedAt: string | null;
  loading: boolean;
  darkMode: boolean;
  onToggleTheme: () => void;
  onRefresh: () => void;
  onOpenControls: () => void;
}

function formatUpdatedTime(iso: string | null): string {
  if (!iso) return "Syncing…";
  try {
    const d = new Date(iso);
    return `Updated ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  } catch {
    return "Live";
  }
}

export function Masthead({
  editionDate,
  greeting,
  healthyCount,
  totalSources,
  fetchedAt,
  loading,
  darkMode,
  onToggleTheme,
  onRefresh,
  onOpenControls,
}: MastheadProps) {
  const allHealthy = totalSources > 0 && healthyCount === totalSources;

  return (
    <header className="border-b border-[var(--rule)] bg-[var(--paper)]/95 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Top edition strip */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--rule)] py-2 text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--ink-tertiary)]">
          <div className="flex items-center gap-2.5 min-w-0 truncate">
            <span
              className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                loading
                  ? "bg-amber-500 animate-pulse-dot"
                  : allHealthy
                  ? "bg-[var(--signal-tech)]"
                  : "bg-[var(--signal-finance)]"
              }`}
            />
            <span className="truncate">{editionDate}</span>
            <span className="hidden sm:inline opacity-40">·</span>
            <span className="hidden sm:inline">
              {totalSources > 0 ? `${healthyCount}/${totalSources} wires live` : "Connecting wires…"}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline">{formatUpdatedTime(fetchedAt)}</span>
            <span className="text-[var(--accent)] font-medium">{greeting}</span>
          </div>
        </div>

        {/* Main broadsheet masthead */}
        <div className="flex flex-col gap-4 py-5 sm:flex-row sm:items-end sm:justify-between sm:py-6">
          <div className="min-w-0">
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold tracking-[-0.025em] leading-[0.98] text-[var(--ink)]">
              Morning Signal<span className="text-[var(--accent)]">.</span>
            </h1>
            <p className="mt-1.5 text-xs sm:text-[13px] text-[var(--ink-secondary)] tracking-tight">
              A 10-minute broadsheet uniting{" "}
              <span className="text-[var(--ink)] font-medium">Tech &amp; AI</span>,{" "}
              <span className="text-[var(--ink)] font-medium">Quant &amp; Markets</span>, and{" "}
              <span className="text-[var(--ink)] font-medium">World &amp; India</span>.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              title="Refresh live feeds (R)"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--rule-strong)] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={onOpenControls}
              title="Sources, OPML & Obsidian digest"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--rule-strong)] bg-[var(--ink)] px-3 py-1.5 text-xs font-medium text-[var(--paper)] transition-opacity hover:opacity-90"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Sources &amp; Export</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={darkMode ? "Switch to warm paper theme" : "Switch to carbon dark theme"}
              title={darkMode ? "Warm paper mode" : "Carbon broadsheet dark mode"}
              className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)] text-[var(--ink)] transition-colors hover:border-[var(--rule-strong)]"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
