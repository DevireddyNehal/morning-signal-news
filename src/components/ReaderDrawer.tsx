"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Bookmark, Check, Clock, MessageSquare, TrendingUp, X } from "lucide-react";
import { getOutletBadgeStyle, SOURCE_MAP } from "@/lib/sources";
import type { Story } from "@/lib/types";
import { timeAgo } from "./StoryCard";

interface ArticleBlock {
  type: "p" | "h2" | "h3" | "blockquote" | "pre" | "li" | "img";
  text: string;
  src?: string;
  alt?: string;
  caption?: string;
}

interface ArticlePayload {
  ok: boolean;
  byline?: string | null;
  heroImage?: string | null;
  readTimeMin?: number;
  wordCount?: number;
  blocks?: ArticleBlock[];
  reason?: string;
}

function ArticleFigure({ src, alt, caption }: { src: string; alt?: string; caption?: string }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <figure className="my-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt || ""}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setHidden(true)}
        className="w-full max-h-[420px] rounded-sm border border-[var(--rule)] object-cover bg-[var(--paper-muted)]"
      />
      {(caption || alt) && (
        <figcaption className="mt-2 font-sans text-xs leading-snug text-[var(--ink-tertiary)]">
          {caption || alt}
        </figcaption>
      )}
    </figure>
  );
}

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
  const [articleState, setArticleState] = useState<{
    loading: boolean;
    data: ArticlePayload | null;
  }>({ loading: false, data: null });

  useEffect(() => {
    if (!story) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [story, onClose]);

  // On-demand reader mode fetch ONLY when the user clicks an article
  useEffect(() => {
    if (!story) {
      setArticleState({ loading: false, data: null });
      return;
    }

    const controller = new AbortController();
    setArticleState({ loading: true, data: null });

    fetch(`/api/article?url=${encodeURIComponent(story.url)}`, {
      signal: controller.signal,
    })
      .then((res) => res.json() as Promise<ArticlePayload>)
      .then((data) => {
        setArticleState({ loading: false, data });
      })
      .catch((err) => {
        if (err instanceof Error && err.name === "AbortError") return;
        setArticleState({ loading: false, data: { ok: false, reason: "Unavailable" } });
      });

    return () => controller.abort();
  }, [story]);

  if (!story) return null;
  const source = SOURCE_MAP[story.sourceId];
  const badgeStyle = getOutletBadgeStyle(story.sourceId, darkMode);
  const fullArticle = articleState.data?.ok ? articleState.data : null;
  const displayReadMin = fullArticle?.readTimeMin ?? story.readTimeMin;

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
        className="animate-drawer relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[var(--rule-strong)] bg-[var(--paper)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--rule)] px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="rounded-sm px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-[0.04em]"
              style={badgeStyle}
            >
              {story.sourceName}
            </span>
            <span className="truncate font-mono text-xs text-[var(--ink-tertiary)]">
              {timeAgo(story.publishedAt)} ago
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reader"
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-[var(--ink-secondary)] transition-colors hover:bg-[var(--paper-muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-9 sm:py-8">
          <div className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-[var(--ink-tertiary)]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {displayReadMin} min read
            </span>
            {publishedFull && (
              <>
                <span>·</span>
                <span>{publishedFull}</span>
              </>
            )}
            {(fullArticle?.byline || story.author) && (
              <>
                <span>·</span>
                <span>{fullArticle?.byline || story.author}</span>
              </>
            )}
          </div>

          <h2 className="font-serif text-2xl sm:text-3xl font-semibold leading-[1.16] tracking-[-0.02em] text-[var(--ink)]">
            {story.title}
          </h2>

          {/* Action strip right below headline so you can jump out or save anytime */}
          <div className="mt-5 flex flex-wrap items-center gap-2 border-y border-[var(--rule)] py-3">
            <a
              href={story.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--rule-strong)] bg-[var(--ink)] px-3.5 py-2 text-xs font-medium text-[var(--paper)] transition-opacity hover:opacity-90"
            >
              <span>Open original</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            {story.commentsUrl && (
              <a
                href={story.commentsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)] px-3 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--rule-strong)]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>{story.commentCount ?? 0}</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => onToggleSave(story)}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-2 text-xs font-medium transition-colors ${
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
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-2 text-xs font-medium transition-colors ${
                isRead
                  ? "border-[var(--signal-tech)] bg-[var(--signal-tech-bg)] text-[var(--signal-tech)]"
                  : "border-[var(--rule)] text-[var(--ink-secondary)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{isRead ? "Read" : "Mark read"}</span>
            </button>

            {typeof story.points === "number" && (
              <span className="ml-auto hidden sm:inline-flex items-center gap-1 font-mono text-xs text-[var(--ink-tertiary)]">
                <TrendingUp className="h-3.5 w-3.5 text-[var(--accent)]" />
                {story.points} pts
              </span>
            )}
          </div>

          {/* Full extracted article (Reader Mode) */}
          {fullArticle?.blocks && fullArticle.blocks.length > 0 ? (
            <div className="mt-6 space-y-4 font-serif text-[18px] leading-[1.72] text-[var(--ink)]">
              {fullArticle.heroImage && (
                <ArticleFigure src={fullArticle.heroImage} alt={story.title} />
              )}
              {fullArticle.blocks.map((block, i) => {
                if (block.type === "img" && block.src) {
                  return (
                    <ArticleFigure
                      key={i}
                      src={block.src}
                      alt={block.alt}
                      caption={block.caption}
                    />
                  );
                }
                if (block.type === "h2") {
                  return (
                    <h3 key={i} className="pt-3 font-serif text-xl font-semibold leading-snug text-[var(--ink)]">
                      {block.text}
                    </h3>
                  );
                }
                if (block.type === "h3") {
                  return (
                    <h4 key={i} className="pt-2 font-serif text-lg font-semibold leading-snug text-[var(--ink)]">
                      {block.text}
                    </h4>
                  );
                }
                if (block.type === "blockquote") {
                  return (
                    <blockquote
                      key={i}
                      className="border-l-2 border-[var(--accent)] pl-4 italic text-[var(--ink-secondary)]"
                    >
                      {block.text}
                    </blockquote>
                  );
                }
                if (block.type === "pre") {
                  return (
                    <pre
                      key={i}
                      className="overflow-x-auto rounded-sm border border-[var(--rule)] bg-[var(--paper-elevated)] p-3.5 font-mono text-[13px] leading-relaxed text-[var(--ink)]"
                    >
                      <code>{block.text}</code>
                    </pre>
                  );
                }
                if (block.type === "li") {
                  return (
                    <p key={i} className="pl-5 relative before:content-['•'] before:absolute before:left-1 before:text-[var(--ink-tertiary)]">
                      {block.text}
                    </p>
                  );
                }
                return <p key={i}>{block.text}</p>;
              })}

              <div className="pt-6 border-t border-[var(--rule)] font-sans text-xs text-[var(--ink-tertiary)] flex items-center justify-between gap-2">
                <span>Reader view · {story.domain}</span>
                <a
                  href={story.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--ink)] underline underline-offset-2 hover:text-[var(--accent)]"
                >
                  View original page
                </a>
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {/* Show RSS summary immediately */}
              <p className="font-serif text-[19px] leading-[1.68] text-[var(--ink)]">
                {story.summary ||
                  `Open the original ${story.sourceName} article to read the full piece.`}
              </p>

              {/* Shimmer while extracting full article */}
              {articleState.loading && (
                <div className="space-y-3 pt-2 animate-pulse" aria-label="Loading article">
                  <div className="h-3.5 w-full rounded-sm bg-[var(--paper-muted)]" />
                  <div className="h-3.5 w-11/12 rounded-sm bg-[var(--paper-muted)]" />
                  <div className="h-3.5 w-4/5 rounded-sm bg-[var(--paper-muted)]" />
                  <div className="h-3.5 w-full rounded-sm bg-[var(--paper-muted)] mt-5" />
                  <div className="h-3.5 w-5/6 rounded-sm bg-[var(--paper-muted)]" />
                </div>
              )}

              {/* Graceful fallback note when publisher restricts extraction */}
              {!articleState.loading && articleState.data && !articleState.data.ok && source && (
                <p className="border-l-2 border-[var(--rule)] pl-4 font-sans text-xs leading-relaxed text-[var(--ink-tertiary)]">
                  Full text isn&apos;t available in reader view for this link — tap{" "}
                  <a
                    href={story.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--ink-secondary)] underline underline-offset-2"
                  >
                    Open original
                  </a>{" "}
                  to read on {story.domain || source.name}.
                </p>
              )}
            </div>
          )}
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
