"use client";

import { useState } from "react";
import { Check, Copy, Download, ExternalLink, Radio, X } from "lucide-react";
import { getOutletBadgeStyle, CATEGORY_META, SOURCES } from "@/lib/sources";
import { generateMarkdownDigest } from "@/lib/export";
import type { CategoryId, SourceHealth, Story } from "@/lib/types";

interface ExportModalProps {
  open: boolean;
  darkMode?: boolean;
  onClose: () => void;
  selectedTopics: CategoryId[];
  sourceHealth: SourceHealth[];
  mutedSources: string[];
  onToggleMute: (sourceId: string) => void;
  onEnableAllSources: () => void;
  stories: Story[];
}

export function ExportModal({
  open,
  darkMode = false,
  onClose,
  selectedTopics,
  sourceHealth,
  mutedSources,
  onToggleMute,
  onEnableAllSources,
  stories,
}: ExportModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const activeTopicSet = new Set(selectedTopics);
  const visibleSources = SOURCES.filter((s) => activeTopicSet.has(s.category));
  const healthMap = Object.fromEntries(sourceHealth.map((h) => [h.id, h]));

  const handleCopyMarkdown = async () => {
    const md = generateMarkdownDigest(stories);
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    const today = new Date().toISOString().slice(0, 10);
    const md = generateMarkdownDigest(stories, today);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${today}-Morning-Signal.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sources and Export"
        className="relative z-10 flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-sm border border-[var(--rule-strong)] bg-[var(--paper)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--rule)] px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[var(--ink)]">
              Sources &amp; Export
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Tune your morning wire stack, or export to Feedly, Inoreader, and Obsidian.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-sm p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--paper-muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-6">
          {/* Export actions */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)] p-4">
              <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--ink-tertiary)]">
                <Radio className="h-3.5 w-3.5 text-[var(--accent)]" />
                RSS Readers
              </div>
              <h3 className="mt-1.5 font-serif text-base font-semibold text-[var(--ink)]">
                OPML Feed Bundle
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                One-click import for Inoreader, Feedly, NetNewsWire, or Miniflux.
              </p>
              <a
                href="/api/opml"
                download="morning-signal-feeds.opml"
                className="mt-3 inline-flex items-center gap-1.5 rounded-sm border border-[var(--rule-strong)] bg-[var(--ink)] px-3 py-1.5 text-xs font-medium text-[var(--paper)] transition-opacity hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download .opml</span>
              </a>
            </div>

            <div className="rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)] p-4">
              <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--ink-tertiary)]">
                <Download className="h-3.5 w-3.5 text-[var(--signal-tech)]" />
                Obsidian / Notes
              </div>
              <h3 className="mt-1.5 font-serif text-base font-semibold text-[var(--ink)]">
                Daily Markdown Digest
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Export today&apos;s top briefing as clean frontmattered Markdown.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--rule-strong)] bg-[var(--ink)] px-3 py-1.5 text-xs font-medium text-[var(--paper)] transition-opacity hover:opacity-90"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Save .md</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--rule)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--rule-strong)]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[var(--signal-tech)]" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Live source health & toggles */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--ink-tertiary)]">
                Active Sources ({visibleSources.filter((s) => !mutedSources.includes(s.id)).length}/{visibleSources.length})
              </h3>
              {mutedSources.length > 0 && (
                <button
                  type="button"
                  onClick={onEnableAllSources}
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Re-enable all
                </button>
              )}
            </div>

            <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
              {visibleSources.map((source) => {
                const health = healthMap[source.id];
                const isMuted = mutedSources.includes(source.id);
                const meta = CATEGORY_META[source.category];

                return (
                  <div
                    key={source.id}
                    className={`flex items-center justify-between gap-3 py-2.5 ${
                      isMuted ? "opacity-50" : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                            !health
                              ? "bg-[var(--ink-tertiary)]"
                              : health.ok
                              ? "bg-[var(--signal-tech)]"
                              : "bg-red-500"
                          }`}
                        />
                        <span className="truncate text-sm font-medium text-[var(--ink)]">
                          {source.name}
                        </span>
                        <span
                          className="hidden sm:inline rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider"
                          style={getOutletBadgeStyle(source.id, darkMode)}
                        >
                          {meta.label}
                        </span>
                        <a
                          href={source.siteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--ink-tertiary)] hover:text-[var(--ink)]"
                          aria-label={`Open ${source.name}`}
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      <p className="mt-0.5 truncate pl-3.5 text-[11px] text-[var(--ink-tertiary)] font-mono">
                        {health
                          ? health.ok
                            ? `${health.count} stories · ${health.latencyMs}ms · ${source.cadence}`
                            : `Offline (${health.error ?? "error"})`
                          : source.cadence}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleMute(source.id)}
                      className={`shrink-0 rounded-sm border px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider transition-colors ${
                        isMuted
                          ? "border-[var(--rule)] text-[var(--ink-tertiary)] hover:text-[var(--ink)]"
                          : "border-[var(--signal-tech)]/40 bg-[var(--signal-tech-bg)] text-[var(--signal-tech)]"
                      }`}
                    >
                      {isMuted ? "Muted" : "On"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
