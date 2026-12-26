"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { CATEGORY_LIST, DEFAULT_TOPICS, TOPIC_PRESETS } from "@/lib/sources";
import type { CategoryId } from "@/lib/types";

interface PreferencesModalProps {
  open: boolean;
  isOnboarding: boolean;
  selectedTopics: CategoryId[];
  onSave: (topics: CategoryId[]) => void;
  onClose: () => void;
}

export function PreferencesModal({
  open,
  isOnboarding,
  selectedTopics,
  onSave,
  onClose,
}: PreferencesModalProps) {
  const [draft, setDraft] = useState<CategoryId[]>(selectedTopics);

  useEffect(() => {
    if (open) setDraft(selectedTopics);
  }, [open, selectedTopics]);

  useEffect(() => {
    if (!open || isOnboarding) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isOnboarding, onClose]);

  if (!open) return null;

  const toggleTopic = (id: CategoryId) => {
    setDraft((prev) => {
      if (prev.includes(id)) {
        // Keep at least 1 topic selected
        if (prev.length <= 1) return prev;
        return prev.filter((t) => t !== id);
      }
      return [...prev, id];
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={() => (isOnboarding ? onSave(DEFAULT_TOPICS) : onClose())}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose your topics"
        className="relative z-10 flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-sm border border-[var(--rule-strong)] bg-[var(--paper)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--rule)] px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-serif text-2xl font-semibold leading-tight text-[var(--ink)]">
              {isOnboarding ? "Pick your morning topics" : "Topic preferences"}
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              No account needed. Saved only in this browser — change anytime.
            </p>
          </div>
          {!isOnboarding && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preferences"
              className="rounded-sm p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--paper-muted)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5">
          {/* Quick presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            {TOPIC_PRESETS.map((preset) => {
              const active =
                preset.topics.length === draft.length &&
                preset.topics.every((t) => draft.includes(t));
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setDraft(preset.topics)}
                  className={`rounded-sm border px-2.5 py-1 text-xs transition-colors ${
                    active
                      ? "border-[var(--rule-strong)] bg-[var(--paper-muted)] text-[var(--ink)] font-medium"
                      : "border-[var(--rule)] text-[var(--ink-secondary)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Clean 2-column topic grid */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CATEGORY_LIST.map((cat) => {
              const selected = draft.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleTopic(cat.id)}
                  className={`flex items-start justify-between gap-2 rounded-sm border px-3.5 py-2.5 text-left transition-colors ${
                    selected
                      ? "border-[var(--rule-strong)] bg-[var(--paper-elevated)]"
                      : "border-[var(--rule)] bg-transparent opacity-70 hover:opacity-100 hover:border-[var(--rule-strong)]/60"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--ink)]">{cat.fullLabel}</div>
                    <div className="mt-0.5 truncate text-[11px] font-mono text-[var(--ink-tertiary)]">
                      {cat.shortHint}
                    </div>
                  </div>
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border transition-colors ${
                      selected
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                        : "border-[var(--rule)]"
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--rule)] bg-[var(--paper-elevated)] px-5 py-3.5 sm:px-6">
          <span className="font-mono text-xs text-[var(--ink-tertiary)] tabular-nums">
            {draft.length} selected
          </span>

          <div className="flex items-center gap-2">
            {isOnboarding ? (
              <button
                type="button"
                onClick={() => onSave(DEFAULT_TOPICS)}
                className="px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                Use defaults
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-sm border border-[var(--rule)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={() => onSave(draft)}
              className="rounded-sm border border-[var(--rule-strong)] bg-[var(--ink)] px-4 py-1.5 text-xs font-medium text-[var(--paper)] transition-opacity hover:opacity-90"
            >
              {isOnboarding ? "Start reading" : "Save topics"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
