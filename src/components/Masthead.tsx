"use client";

import { Moon, Pause, Play, RefreshCw, RotateCcw, SlidersHorizontal, Sun } from "lucide-react";

interface MastheadProps {
  editionDate: string;
  healthyCount: number;
  totalSources: number;
  loading: boolean;
  darkMode: boolean;
  timerSeconds: number;
  timerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onToggleTheme: () => void;
  onRefresh: () => void;
  onOpenControls: () => void;
}

const TOTAL_RITUAL_SECONDS = 10 * 60;

function formatTimer(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function Masthead({
  editionDate,
  healthyCount,
  totalSources,
  loading,
  darkMode,
  timerSeconds,
  timerRunning,
  onToggleTimer,
  onResetTimer,
  onToggleTheme,
  onRefresh,
  onOpenControls,
}: MastheadProps) {
  const allHealthy = totalSources > 0 && healthyCount === totalSources;
  const remaining = Math.max(0, TOTAL_RITUAL_SECONDS - timerSeconds);
  const pct = Math.min(100, (timerSeconds / TOTAL_RITUAL_SECONDS) * 100);

  return (
    <header className="relative border-b border-[var(--rule)] bg-[var(--paper)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-[-0.025em] leading-none text-[var(--ink)]">
            Morning Signal
          </h1>
          <div className="mt-1.5 flex items-center gap-2 text-xs font-mono text-[var(--ink-tertiary)]">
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
              {totalSources > 0 ? `${healthyCount}/${totalSources} live` : "Syncing…"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Compact 10-minute timer control (mobile-friendly touch target) */}
          <div className="flex items-center rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)]">
            <button
              type="button"
              onClick={onToggleTimer}
              aria-label={timerRunning ? "Pause 10-minute timer" : "Start 10-minute timer"}
              title={timerRunning ? "Pause timer" : "Start 10-minute reading timer"}
              className="inline-flex h-8 items-center gap-1.5 px-2.5 font-mono text-xs tabular-nums text-[var(--ink)] transition-colors hover:bg-[var(--paper-muted)]"
            >
              {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">
                {remaining === 0 ? "Done" : formatTimer(remaining)}
              </span>
            </button>
            {timerSeconds > 0 && (
              <button
                type="button"
                onClick={onResetTimer}
                aria-label="Reset timer"
                title="Reset timer"
                className="inline-flex h-8 w-8 items-center justify-center border-l border-[var(--rule)] text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--paper-muted)] hover:text-[var(--ink)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh feeds"
            title="Refresh feeds (R)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)] text-[var(--ink)] transition-colors hover:border-[var(--rule-strong)] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>

          <button
            type="button"
            onClick={onOpenControls}
            aria-label="Sources and export"
            title="Manage sources, OPML & Markdown export"
            className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)] px-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--rule-strong)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sources</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            title={darkMode ? "Warm paper mode" : "Carbon dark mode"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)] text-[var(--ink)] transition-colors hover:border-[var(--rule-strong)]"
          >
            {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Subtle hairline progress bar only while timer is active */}
      {timerSeconds > 0 && (
        <div className="absolute bottom-0 left-0 h-[2px] w-full bg-[var(--rule)]/50">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </header>
  );
}
