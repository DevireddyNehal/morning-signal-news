"use client";

import { ArrowUpRight, Bookmark, Check, MessageSquare, TrendingUp } from "lucide-react";
import { getOutletBadgeStyle } from "@/lib/sources";
import type { Story } from "@/lib/types";

interface StoryCardProps {
  story: Story;
  variant?: "lead" | "column" | "row";
  index?: number;
  darkMode?: boolean;
  isSaved: boolean;
  isRead: boolean;
  isSelected?: boolean;
  onOpen: (story: Story) => void;
  onToggleSave: (story: Story) => void;
}

export function timeAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return "just now";
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
}

export function StoryCard({
  story,
  variant = "column",
  index,
  darkMode = false,
  isSaved,
  isRead,
  isSelected = false,
  onOpen,
  onToggleSave,
}: StoryCardProps) {
  const badgeStyle = getOutletBadgeStyle(story.sourceId, darkMode);

  if (variant === "lead") {
    return (
      <article
        onClick={() => onOpen(story)}
        className={`group cursor-pointer border-b-2 border-[var(--rule-strong)] pb-6 transition-colors ${
          isSelected ? "bg-[var(--paper-muted)]/60 -mx-3 px-3 pt-2 rounded-sm" : ""
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs font-mono">
          <span
            className="inline-flex items-center gap-1 rounded-sm px-2 py-0.5 font-semibold uppercase tracking-[0.06em]"
            style={badgeStyle}
          >
            Top · {story.sourceShort}
          </span>
          <span className="text-[var(--ink-tertiary)]">{timeAgo(story.publishedAt)} ago</span>
          <span className="text-[var(--ink-tertiary)]">·</span>
          <span className="text-[var(--ink-tertiary)]">{story.readTimeMin} min read</span>
          {story.domain && (
            <>
              <span className="hidden sm:inline text-[var(--ink-tertiary)]">·</span>
              <span className="hidden sm:inline text-[var(--ink-tertiary)]">{story.domain}</span>
            </>
          )}
        </div>

        <h2
          className={`font-serif text-3xl sm:text-4xl font-semibold leading-[1.12] tracking-[-0.02em] transition-colors group-hover:text-[var(--accent)] ${
            isRead ? "opacity-60" : "text-[var(--ink)]"
          }`}
        >
          {story.title}
        </h2>

        {story.summary && (
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] line-clamp-3">
            {story.summary}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-[13px] font-mono text-[var(--ink-tertiary)]">
            {typeof story.points === "number" && (
              <span className="inline-flex items-center gap-1 text-[var(--ink-secondary)]">
                <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
                {story.points} pts
              </span>
            )}
            {typeof story.commentCount === "number" && story.commentsUrl && (
              <a
                href={story.commentsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 hover:text-[var(--ink)]"
              >
                <MessageSquare className="h-4 w-4" />
                {story.commentCount} comments
              </a>
            )}
            {isRead && (
              <span className="inline-flex items-center gap-1 text-[var(--signal-tech)]">
                <Check className="h-4 w-4" />
                Read
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(story);
              }}
              aria-label={isSaved ? "Remove bookmark" : "Save story"}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                isSaved
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--rule)] text-[var(--ink-secondary)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
              <span>{isSaved ? "Saved" : "Save"}</span>
            </button>
            <a
              href={story.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--rule)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--rule-strong)]"
            >
              <span>Read</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </article>
    );
  }

  if (variant === "row") {
    return (
      <article
        onClick={() => onOpen(story)}
        className={`group flex cursor-pointer items-start gap-3.5 border-b border-[var(--rule)] py-4 px-2 -mx-2 transition-colors hover:bg-[var(--paper-elevated)] ${
          isSelected ? "bg-[var(--paper-muted)]/75" : ""
        }`}
      >
        {typeof index === "number" && (
          <span className="mt-1 w-6 shrink-0 font-mono text-xs tabular-nums text-[var(--ink-tertiary)]">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[var(--ink-tertiary)]">
            <span
              className="rounded-sm px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em]"
              style={badgeStyle}
            >
              {story.sourceShort}
            </span>
            <span>{timeAgo(story.publishedAt)}</span>
            <span>·</span>
            <span>{story.readTimeMin}m</span>
            {typeof story.points === "number" && (
              <>
                <span>·</span>
                <span className="text-[var(--ink-secondary)]">{story.points} pts</span>
              </>
            )}
            {story.domain && (
              <>
                <span className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">{story.domain}</span>
              </>
            )}
          </div>

          <h3
            className={`mt-1.5 font-serif text-[19px] sm:text-[20px] font-medium leading-[1.3] tracking-[-0.01em] transition-colors group-hover:text-[var(--accent)] ${
              isRead ? "opacity-55" : "text-[var(--ink)]"
            }`}
          >
            {story.title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 pt-1">
          {isRead && (
            <span className="hidden sm:inline-flex items-center text-[var(--signal-tech)]" title="Read">
              <Check className="h-4 w-4" />
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(story);
            }}
            aria-label={isSaved ? "Remove bookmark" : "Save story"}
            className={`rounded-sm p-1.5 transition-colors ${
              isSaved
                ? "text-[var(--accent)]"
                : "text-[var(--ink-tertiary)] hover:bg-[var(--paper-muted)] hover:text-[var(--ink)]"
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
          </button>
          <a
            href={story.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Open article in new tab"
            className="rounded-sm p-1.5 text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--paper-muted)] hover:text-[var(--ink)]"
          >
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </article>
    );
  }

  // Default: "column" card
  return (
    <article
      onClick={() => onOpen(story)}
      className={`group flex h-full cursor-pointer flex-col justify-between border-b border-[var(--rule)] pb-5 pt-3.5 transition-colors ${
        isSelected ? "bg-[var(--paper-muted)]/60 -mx-2 px-2 rounded-sm" : ""
      }`}
    >
      <div>
        <div className="mb-2 flex items-center justify-between gap-2 text-xs font-mono">
          <span
            className="truncate rounded-sm px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em]"
            style={badgeStyle}
          >
            {story.sourceShort}
          </span>
          <span className="shrink-0 text-[var(--ink-tertiary)]">
            {timeAgo(story.publishedAt)} · {story.readTimeMin}m
          </span>
        </div>

        <h3
          className={`font-serif text-[20px] font-semibold leading-[1.26] tracking-[-0.012em] transition-colors group-hover:text-[var(--accent)] ${
            isRead ? "opacity-55" : "text-[var(--ink)]"
          }`}
        >
          {story.title}
        </h3>

        {story.summary && (
          <p className="mt-2.5 text-[14px] leading-[1.56] text-[var(--ink-secondary)] line-clamp-2">
            {story.summary}
          </p>
        )}
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 text-xs font-mono text-[var(--ink-tertiary)]">
        <div className="flex items-center gap-2.5 min-w-0 truncate">
          {typeof story.points === "number" && (
            <span className="text-[var(--ink-secondary)]">{story.points} pts</span>
          )}
          {typeof story.commentCount === "number" && story.commentCount > 0 && story.commentsUrl ? (
            <a
              href={story.commentsUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 hover:text-[var(--ink)]"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              {story.commentCount}
            </a>
          ) : (
            <span className="truncate">{story.domain}</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isRead && <Check className="h-4 w-4 text-[var(--signal-tech)]" />}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(story);
            }}
            aria-label={isSaved ? "Remove bookmark" : "Save story"}
            className={`rounded-sm p-1 transition-colors ${
              isSaved ? "text-[var(--accent)]" : "hover:text-[var(--ink)]"
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
          </button>
          <a
            href={story.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Open original"
            className="rounded-sm p-1 hover:text-[var(--ink)]"
          >
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </article>
  );
}
