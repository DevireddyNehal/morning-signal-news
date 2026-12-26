"use client";

import { ArrowUpRight, Bookmark, Check, MessageSquare, TrendingUp } from "lucide-react";
import { CATEGORY_META } from "@/lib/sources";
import type { Story } from "@/lib/types";

interface StoryCardProps {
  story: Story;
  variant?: "lead" | "column" | "row";
  index?: number;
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
  isSaved,
  isRead,
  isSelected = false,
  onOpen,
  onToggleSave,
}: StoryCardProps) {
  const meta = CATEGORY_META[story.category];

  if (variant === "lead") {
    return (
      <article
        onClick={() => onOpen(story)}
        className={`group cursor-pointer border-b-2 border-[var(--rule-strong)] pb-6 transition-colors ${
          isSelected ? "bg-[var(--paper-muted)]/60 -mx-3 px-3 pt-2 rounded-sm" : ""
        }`}
      >
        <div className="mb-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono uppercase tracking-[0.08em]">
          <span
            className="inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-semibold"
            style={{ color: meta.color, backgroundColor: meta.bg }}
          >
            Lead · {story.sourceShort}
          </span>
          <span className="text-[var(--ink-tertiary)]">{timeAgo(story.publishedAt)} ago</span>
          <span className="text-[var(--ink-tertiary)]">·</span>
          <span className="text-[var(--ink-tertiary)]">{story.readTimeMin} min read</span>
          {story.domain && (
            <>
              <span className="hidden sm:inline text-[var(--ink-tertiary)]">·</span>
              <span className="hidden sm:inline text-[var(--ink-tertiary)] lowercase tracking-normal">
                {story.domain}
              </span>
            </>
          )}
        </div>

        <h2
          className={`font-serif text-2xl sm:text-3xl lg:text-[2.15rem] font-semibold leading-[1.12] tracking-[-0.02em] transition-colors group-hover:text-[var(--accent)] ${
            isRead ? "opacity-60" : "text-[var(--ink)]"
          }`}
        >
          {story.title}
        </h2>

        {story.summary && (
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--ink-secondary)] line-clamp-3">
            {story.summary}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs font-mono text-[var(--ink-tertiary)]">
            {typeof story.points === "number" && (
              <span className="inline-flex items-center gap-1 text-[var(--ink-secondary)]">
                <TrendingUp className="h-3.5 w-3.5 text-[var(--accent)]" />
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
                <MessageSquare className="h-3.5 w-3.5" />
                {story.commentCount} comments
              </a>
            )}
            {isRead && (
              <span className="inline-flex items-center gap-1 text-[var(--signal-tech)]">
                <Check className="h-3.5 w-3.5" />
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
              className={`inline-flex items-center gap-1 rounded-sm border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                isSaved
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--rule)] text-[var(--ink-secondary)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
              }`}
            >
              <Bookmark className={`h-3 w-3 ${isSaved ? "fill-current" : ""}`} />
              <span>{isSaved ? "Saved" : "Save"}</span>
            </button>
            <a
              href={story.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 rounded-sm border border-[var(--rule)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--rule-strong)]"
            >
              <span>Read</span>
              <ArrowUpRight className="h-3 w-3" />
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
        className={`group flex cursor-pointer items-start gap-3 border-b border-[var(--rule)] py-3.5 px-2 -mx-2 transition-colors hover:bg-[var(--paper-elevated)] ${
          isSelected ? "bg-[var(--paper-muted)]/75" : ""
        }`}
      >
        {typeof index === "number" && (
          <span className="mt-0.5 w-6 shrink-0 font-mono text-xs tabular-nums text-[var(--ink-tertiary)]">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] font-mono uppercase tracking-[0.07em] text-[var(--ink-tertiary)]">
            <span className="font-semibold" style={{ color: meta.color }}>
              {story.sourceShort}
            </span>
            <span>·</span>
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
                <span className="hidden sm:inline lowercase tracking-normal">{story.domain}</span>
              </>
            )}
          </div>

          <h3
            className={`mt-1 font-serif text-[17px] font-medium leading-[1.28] tracking-[-0.01em] transition-colors group-hover:text-[var(--accent)] ${
              isRead ? "opacity-55" : "text-[var(--ink)]"
            }`}
          >
            {story.title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
          {isRead && (
            <span className="hidden sm:inline-flex items-center text-[var(--signal-tech)]" title="Read">
              <Check className="h-3.5 w-3.5" />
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
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
          </button>
          <a
            href={story.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Open article in new tab"
            className="rounded-sm p-1.5 text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--paper-muted)] hover:text-[var(--ink)]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </article>
    );
  }

  // Default: "column" card
  return (
    <article
      onClick={() => onOpen(story)}
      className={`group flex h-full cursor-pointer flex-col justify-between border-b border-[var(--rule)] pb-4 pt-3 transition-colors ${
        isSelected ? "bg-[var(--paper-muted)]/60 -mx-2 px-2 rounded-sm" : ""
      }`}
    >
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[10.5px] font-mono uppercase tracking-[0.07em]">
          <span className="truncate font-semibold" style={{ color: meta.color }}>
            {story.sourceShort}
          </span>
          <span className="shrink-0 text-[var(--ink-tertiary)]">
            {timeAgo(story.publishedAt)} · {story.readTimeMin}m
          </span>
        </div>

        <h3
          className={`font-serif text-[18px] font-semibold leading-[1.24] tracking-[-0.012em] transition-colors group-hover:text-[var(--accent)] ${
            isRead ? "opacity-55" : "text-[var(--ink)]"
          }`}
        >
          {story.title}
        </h3>

        {story.summary && (
          <p className="mt-2 text-[13px] leading-[1.52] text-[var(--ink-secondary)] line-clamp-2">
            {story.summary}
          </p>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--ink-tertiary)]">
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
              className="inline-flex items-center gap-0.5 hover:text-[var(--ink)]"
            >
              <MessageSquare className="h-3 w-3" />
              {story.commentCount}
            </a>
          ) : (
            <span className="truncate lowercase tracking-normal">{story.domain}</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isRead && <Check className="h-3.5 w-3.5 text-[var(--signal-tech)]" />}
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
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
          </button>
          <a
            href={story.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Open original"
            className="rounded-sm p-1 hover:text-[var(--ink)]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}
