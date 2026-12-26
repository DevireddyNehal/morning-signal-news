"use client";

import { useEffect } from "react";
import { ArrowUpRight, Bookmark, Check, Clock, MessageSquare, TrendingUp, X } from "lucide-react";
import { getOutletBadgeStyle, CATEGORY_META, SOURCE_MAP } from "@/lib/sources";
import type { Story } from "@/lib/types";
import { timeAgo } from "./StoryCard";

interface ReaderDrawerProps {
  story: Story | null;
  darkMode?: boolean;
  isSaved: boolean;
  isRead: boolean;
  onClose: () => void;
  onToggleSave: (story: Story) => void;
  onToggleRead: (story: Story) => void;
}

export function ReaderDrawer({
  story,
  darkMode = false,
  isSaved,
  isRead,
  onClose,
  onToggleSave,
  onToggleRead,
}: ReaderDrawerProps) {
  useEffect(() => {
    if (!story) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [story, onClose]);

  if (!story) return null;
  const meta = CATEGORY_META[story.category];
  const source = SOURCE_MAP[story.sourceId];
  const badgeStyle = getOutletBadgeStyle(story.sourceId, darkMode);

  const publishedFull = (() => {
    try {
      return new Date(story.publishedAt).toLocaleString([], {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  })();

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={story.title}
        className="animate-drawer relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[var(--rule-strong)] bg-[var(--paper)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--rule)] px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="rounded-sm px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-[0.05em]"
              style={badgeStyle}
            >
              {story.sourceName}
            </span>
            <span className="truncate font-mono text-[11px] text-[var(--ink-tertiary)]">
              {timeAgo(story.publishedAt)} ago
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reader preview"
            className="rounded-sm p-1.5 text-[var(--ink-secondary)] transition-colors hover:bg-[var(--paper-muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-tertiary)]">
            <span>{meta.fullLabel}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {story.readTimeMin} min read
            </span>
            {publishedFull && (
              <>
                <span>·</span>
                <span className="normal-case tracking-normal">{publishedFull}</span>
              </>
            )}
          </div>

          <h2 className="font-serif text-2xl sm:text-3xl font-semibold leading-[1.16] tracking-[-0.02em] text-[var(--ink)]">
            {story.title}
          </h2>

          {(typeof story.points === "number" || story.author || story.domain) && (
            <div className="mt-4 flex flex-wrap items-center gap-3 border-y border-[var(--rule)] py-2.5 font-mono text-xs text-[var(--ink-secondary)]">
              {typeof story.points === "number" && (
                <span className="inline-flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {story.points} points
                </span>
              )}
              {typeof story.commentCount === "number" && (
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5" />
                  {story.commentCount} comments
                </span>
              )}
              {story.author && <span>by {story.author}</span>}
              {story.domain && <span className="text-[var(--ink-tertiary)]">{story.domain}</span>}
            </div>
          )}

          <div className="mt-6 space-y-4 font-serif text-[18px] leading-[1.68] text-[var(--ink-secondary)]">
            <p className="text-[var(--ink)]">
              {story.summary ||
                `This dispatch from ${story.sourceName} is ready to read in full at the original publication.`}
            </p>
            {source && (
              <p className="border-l-2 border-[var(--rule)] pl-4 font-sans text-xs leading-relaxed text-[var(--ink-tertiary)]">
                <strong className="font-medium text-[var(--ink-secondary)]">{source.name}:</strong>{" "}
                {source.description}
              </p>
            )}
          </div>

          {/* Primary CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-2.5">
            <a
              href={story.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--rule-strong)] bg-[var(--ink)] px-4 py-2.5 text-xs font-medium text-[var(--paper)] transition-opacity hover:opacity-90"
            >
              <span>Read full article</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            {story.commentsUrl && (
              <a
                href={story.commentsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)] px-4 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--rule-strong)]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>HN Discussion</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => onToggleSave(story)}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3.5 py-2.5 text-xs font-medium transition-colors ${
                isSaved
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--rule)] text-[var(--ink-secondary)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
              <span>{isSaved ? "Saved" : "Save"}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleRead(story)}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3.5 py-2.5 text-xs font-medium transition-colors ${
                isRead
                  ? "border-[var(--signal-tech)] bg-[var(--signal-tech-bg)] text-[var(--signal-tech)]"
                  : "border-[var(--rule)] text-[var(--ink-secondary)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{isRead ? "Read" : "Mark read"}</span>
            </button>
          </div>
        </div>

        {/* Footer keyboard hints (desktop only) */}
        <div className="hidden sm:flex items-center justify-between border-t border-[var(--rule)] bg-[var(--paper-elevated)] px-6 py-2.5 font-mono text-[11px] text-[var(--ink-tertiary)]">
          <span>Esc to close</span>
          <span>S to save · R to refresh</span>
        </div>
      </aside>
    </div>
  );
}
