"use client";

import { useState } from "react";
import { isStrongLead } from "@/lib/signals";
import { countApproved } from "./drafts";
import { LeadCard } from "./LeadCard";
import { SearchForm } from "./SearchForm";
import { SourceStatus } from "./SourceStatus";
import { useDrafts } from "./useDrafts";
import { useLeadSearch } from "./useLeadSearch";
import { buttonLink } from "./ui";

/** Composes the search, results, and review flow. Holds no business logic of its own. */
export function Workspace() {
  const { state, search } = useLeadSearch();
  const { drafts, generate, edit, review } = useDrafts();
  const [showWeak, setShowWeak] = useState(false);

  const response = state.status === "success" ? state.response : null;
  const allLeads = response?.leads ?? [];
  const strongCount = allLeads.filter(isStrongLead).length;
  const hiddenCount = allLeads.length - strongCount;
  const visible = showWeak ? allLeads : allLeads.filter(isStrongLead);
  const everySourceFailed = response !== null && response.sources.every((s) => s.status === "error");

  return (
    <div className="space-y-6">
      <SearchForm loading={state.status === "loading"} onSearch={search} />

      {state.status === "loading" && (
        <p role="status" className="text-sm text-slate-500">
          Searching public posts…
        </p>
      )}

      {state.status === "error" && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {state.message}
        </p>
      )}

      {response && (
        <section aria-label="Results" className="space-y-3">
          <SourceStatus sources={response.sources} />

          {allLeads.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
              <span>
                {strongCount} strong {strongCount === 1 ? "match" : "matches"}
                {hiddenCount > 0 && `, ${hiddenCount} weak`} · {countApproved(drafts)} approved
              </span>
              {hiddenCount > 0 && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showWeak} onChange={(e) => setShowWeak(e.target.checked)} />
                  Show weak matches
                </label>
              )}
            </div>
          )}

          {everySourceFailed ? (
            <p className="text-sm text-slate-600">No results because every source failed. Try again in a moment.</p>
          ) : allLeads.length === 0 ? (
            <p className="text-sm text-slate-600">
              No public posts found for {response.terms.map((t) => `“${t}”`).join(", ")}. Try broader hashtags or
              another source.
            </p>
          ) : visible.length === 0 ? (
            <p className="text-sm text-slate-600">
              No strong matches, but {hiddenCount} weak {hiddenCount === 1 ? "match was" : "matches were"} found.{" "}
              <button type="button" onClick={() => setShowWeak(true)} className={buttonLink}>
                Show them
              </button>
            </p>
          ) : (
            visible.map((lead) => (
              <LeadCard
                key={lead.post.id}
                lead={lead}
                draft={drafts[lead.post.id]}
                onGenerate={generate}
                onEdit={edit}
                onReview={review}
              />
            ))
          )}
        </section>
      )}
    </div>
  );
}
