import { timeAgo } from "@/lib/format";
import { STRONG_SCORE } from "@/lib/signals";
import type { Lead, LifeEvent } from "@/lib/types";
import { DraftPanel } from "./DraftPanel";
import type { DraftState, Review } from "./drafts";
import { buttonLink } from "./ui";

const EVENT_STYLES: Record<LifeEvent, string> = {
  "new-baby": "bg-pink-100 text-pink-800",
  "new-home": "bg-emerald-100 text-emerald-800",
  "lost-parent": "bg-violet-100 text-violet-800",
  "new-business": "bg-amber-100 text-amber-800",
};

interface Props {
  lead: Lead;
  draft: DraftState | undefined;
  onGenerate: (lead: Lead) => void;
  onEdit: (id: string, text: string) => void;
  onReview: (id: string, review: Review) => void;
}

export function LeadCard({ lead, draft, onGenerate, onEdit, onReview }: Props) {
  const { post, signal } = lead;
  const skipped = draft?.status === "ready" && draft.review === "skipped";
  const weak = !signal || signal.score < STRONG_SCORE;

  return (
    <article className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${skipped ? "opacity-60" : ""}`}>
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="font-medium text-slate-900">{post.authorName}</span>
        <span className="text-slate-500">{post.author}</span>
        <span className="text-slate-400">· {timeAgo(post.createdAt)}</span>
        {post.source === "sample" && (
          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-700">Sample</span>
        )}
        {signal && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${weak ? "bg-slate-100 text-slate-600" : EVENT_STYLES[signal.event]}`}
            title="How strongly this post suggests a life event, 0 to 100"
          >
            {signal.label} · {signal.score}
            {weak && " (weak)"}
          </span>
        )}
      </header>

      <p className="mt-2 whitespace-pre-wrap break-words text-slate-800">{post.text}</p>

      {signal && (
        <p className="mt-2 text-xs text-slate-500">
          Matched: {signal.evidence.map((phrase) => `“${phrase}”`).join(", ")}
        </p>
      )}
      {signal?.sensitive && (
        <p role="note" className="mt-2 rounded-md bg-violet-50 px-2 py-1 text-xs text-violet-900">
          Sensitive: this person is grieving. Offer condolences only, no pitch and no offer, and consider not replying at all.
        </p>
      )}

      <a href={post.url} target="_blank" rel="noopener noreferrer" className={`${buttonLink} mt-2 inline-block`}>
        View original post ↗
      </a>

      <DraftPanel
        draft={draft}
        onGenerate={() => onGenerate(lead)}
        onEdit={(text) => onEdit(post.id, text)}
        onReview={(review) => onReview(post.id, review)}
      />
    </article>
  );
}
