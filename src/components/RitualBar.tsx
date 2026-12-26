"use client";

import { CheckCircle2, LayoutGrid, List, Pause, Play, RotateCcw } from "lucide-react";
import { RITUAL_PHASES } from "@/lib/sources";
import type { RitualPhaseId, ViewMode } from "@/lib/types";

interface RitualBarProps {
  activePhase: RitualPhaseId | "all";
  onSelectPhase: (phase: RitualPhaseId | "all") => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  timerSeconds: number;
  timerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  readCount: number;
}

const TOTAL_RITUAL_SECONDS = 10 * 60;

function formatTimer(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function RitualBar({
  activePhase,
  onSelectPhase,
  viewMode,
  onChangeViewMode,
  timerSeconds,
  timerRunning,
  onToggleTimer,
  onResetTimer,
  readCount,
}: RitualBarProps) {
  const remaining = Math.max(0, TOTAL_RITUAL_SECONDS - timerSeconds);
  const pct = Math.min(100, (timerSeconds / TOTAL_RITUAL_SECONDS) * 100);
  const done = remaining === 0;

  return (
    <section className="border-b border-[var(--rule)] bg-[var(--paper-elevated)]/70">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* 3-phase ritual selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => onSelectPhase("all")}
              className={`shrink-0 rounded-sm border px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-[0.06em] transition-colors ${
                activePhase === "all"
                  ? "border-[var(--rule-strong)] bg-[var(--ink)] text-[var(--paper)]"
                  : "border-[var(--rule)] bg-transparent text-[var(--ink-secondary)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
              }`}
            >
              Full Ritual
            </button>

            {RITUAL_PHASES.map((phase) => {
              const isActive = activePhase === phase.id;
              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => onSelectPhase(isActive ? "all" : phase.id)}
                  title={phase.description}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 text-[11px] transition-colors ${
                    isActive
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)] font-medium"
                      : "border-[var(--rule)] bg-transparent text-[var(--ink-secondary)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-70">{phase.step}</span>
                  <span className="font-medium">{phase.label}</span>
                  <span className="font-mono text-[10px] text-[var(--ink-tertiary)]">{phase.minutes}m</span>
                </button>
              );
            })}
          </div>

          {/* Right: 10-min pacing timer + View Mode */}
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <div className="flex items-center gap-2 rounded-sm border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1">
              <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums text-[var(--ink)]">
                {done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--signal-tech)]" />
                ) : (
                  <span className="text-[10px] uppercase tracking-wider text-[var(--ink-tertiary)]">
                    Pace
                  </span>
                )}
                <span className={done ? "text-[var(--signal-tech)] font-medium" : "font-medium"}>
                  {done ? "Complete" : formatTimer(remaining)}
                </span>
              </div>

              <button
                type="button"
                onClick={onToggleTimer}
                aria-label={timerRunning ? "Pause 10-minute timer" : "Start 10-minute timer"}
                className="rounded-sm p-0.5 text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              </button>

              {timerSeconds > 0 && (
                <button
                  type="button"
                  onClick={onResetTimer}
                  aria-label="Reset timer"
                  className="rounded-sm p-0.5 text-[var(--ink-tertiary)] hover:text-[var(--ink)]"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              )}

              <span className="h-3 w-px bg-[var(--rule)]" />
              <span className="font-mono text-[11px] text-[var(--ink-tertiary)] tabular-nums">
                {readCount} read
              </span>
            </div>

            {/* Briefing vs Stream toggle */}
            <div className="inline-flex rounded-sm border border-[var(--rule)] bg-[var(--paper)] p-0.5">
              <button
                type="button"
                onClick={() => onChangeViewMode("briefing")}
                className={`inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[11px] font-medium transition-colors ${
                  viewMode === "briefing"
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
                title="Structured broadsheet layout"
              >
                <LayoutGrid className="h-3 w-3" />
                <span className="hidden sm:inline">Edition</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode("stream")}
                className={`inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[11px] font-medium transition-colors ${
                  viewMode === "stream"
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
                title="Dense chronological & ranked stream"
              >
                <List className="h-3 w-3" />
                <span className="hidden sm:inline">Stream</span>
              </button>
            </div>
          </div>
        </div>

        {/* Hairline ritual progress bar */}
        {timerSeconds > 0 && (
          <div className="mt-2.5 h-[2px] w-full overflow-hidden bg-[var(--rule)]/70">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
