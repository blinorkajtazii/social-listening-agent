"use client";

import { useState } from "react";
import type { DraftState, Review } from "./drafts";
import { buttonLink, buttonPrimary, buttonSecondary } from "./ui";

interface Props {
  draft: DraftState | undefined;
  onGenerate: () => void;
  onEdit: (text: string) => void;
  onReview: (review: Review) => void;
}

/** The human-review gate: a draft is only "approved" once a person clicks it. */
export function DraftPanel({ draft, onGenerate, onEdit, onReview }: Props) {
  const [copyFailed, setCopyFailed] = useState(false);

  if (!draft) {
    return (
      <button type="button" onClick={onGenerate} className={`${buttonSecondary} mt-3`}>
        Suggest a reply
      </button>
    );
  }

  if (draft.status === "loading") {
    return (
      <p role="status" className="mt-3 text-sm text-slate-500">
        Drafting a reply…
      </p>
    );
  }

  if (draft.status === "error") {
    return (
      <div className="mt-3 flex items-center gap-3">
        <p role="alert" className="text-sm text-red-700">
          {draft.message}
        </p>
        <button type="button" onClick={onGenerate} className={buttonSecondary}>
          Try again
        </button>
      </div>
    );
  }

  const { text, origin, note, review } = draft;

  async function approveAndCopy() {
    onReview("approved");
    try {
      await navigator.clipboard.writeText(text);
      setCopyFailed(false);
    } catch {
      setCopyFailed(true); // clipboard can be blocked; the text is still on screen to copy by hand
    }
  }

  return (
    <div className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span className="font-medium text-slate-700">{origin === "ai" ? "Claude draft" : "Template draft"}</span>
        <span>{text.length} characters</span>
      </div>
      {note && <p className="text-xs text-amber-800">{note}</p>}

      <textarea
        aria-label="Suggested reply"
        value={text}
        onChange={(event) => onEdit(event.target.value)}
        readOnly={review === "skipped"}
        rows={4}
        className="w-full resize-y rounded-lg border border-slate-300 bg-white p-2 text-sm focus-visible:outline-2 focus-visible:outline-indigo-600 read-only:bg-slate-100 read-only:text-slate-500"
      />

      {review === "pending" && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={approveAndCopy} className={buttonPrimary}>
            Approve &amp; copy
          </button>
          <button type="button" onClick={onGenerate} className={buttonSecondary} title="Replaces any edits you made">
            Regenerate
          </button>
          <button type="button" onClick={() => onReview("skipped")} className={buttonSecondary}>
            Skip
          </button>
        </div>
      )}

      {review === "approved" && (
        <div className="flex flex-wrap items-center gap-3 text-sm" role="status">
          <span className="font-medium text-emerald-700">
            {copyFailed ? "Approved. Copy the text above by hand." : "Approved and copied."}
          </span>
          <span className="text-slate-500">Post it yourself from the original link. Nothing is sent from here.</span>
          <button type="button" onClick={() => void approveAndCopy()} className={buttonLink}>
            Copy again
          </button>
          <button type="button" onClick={() => onReview("pending")} className={buttonLink}>
            Undo
          </button>
        </div>
      )}

      {review === "skipped" && (
        <div className="flex items-center gap-3 text-sm text-slate-500">
          Skipped.
          <button type="button" onClick={() => onReview("pending")} className={buttonLink}>
            Restore
          </button>
        </div>
      )}
    </div>
  );
}
