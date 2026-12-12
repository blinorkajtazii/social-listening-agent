"use client";

import { useState, type FormEvent } from "react";
import { extractTerms, MAX_TERMS, parseKeywords } from "@/lib/keywords";
import { SOURCE_CATALOG } from "@/lib/sources/catalog";
import { SOURCE_IDS, type SourceId } from "@/lib/types";
import { buttonPrimary } from "./ui";

const EXAMPLES = ["new baby, #pregnant", "#firsthome, house hunting", "started my own business"];

const defaultSources = () => SOURCE_IDS.filter((id) => SOURCE_CATALOG[id].defaultOn);

interface Props {
  loading: boolean;
  onSearch: (query: string, sources: SourceId[]) => void;
}

export function SearchForm({ loading, onSearch }: Props) {
  const [query, setQuery] = useState("");
  const [sources, setSources] = useState<SourceId[]>(defaultSources);

  const terms = parseKeywords(query);
  const overLimit = extractTerms(query).length > MAX_TERMS;
  // Not blocked while loading: fixing a typo during a slow search must work.
  // The hook cancels the old request and only the newest result is shown.
  const canSubmit = terms.length > 0 && sources.length > 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (canSubmit) onSearch(query, sources);
  }

  function toggleSource(id: SourceId) {
    setSources((current) => (current.includes(id) ? current.filter((s) => s !== id) : [...current, id]));
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <label htmlFor="keywords" className="block text-sm font-medium text-slate-800">
          Keywords or hashtags
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="keywords"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="new baby, #firsthome, lost my dad"
            maxLength={300}
            autoComplete="off"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-indigo-600"
          />
          <button type="submit" disabled={!canSubmit} className={buttonPrimary}>
            {loading ? "Searching…" : "Find people"}
          </button>
        </div>
        <p className="mt-1.5 min-h-5 text-xs text-slate-500" aria-live="polite">
          {terms.length > 0 ? `Searching for: ${terms.join(" · ")}` : "Separate terms with commas."}
          {overLimit && ` Only the first ${MAX_TERMS} are used.`}
        </p>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-slate-800">Sources</legend>
        <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
          {SOURCE_IDS.map((id) => (
            <label key={id} className="flex items-center gap-2 text-sm text-slate-700" title={SOURCE_CATALOG[id].description}>
              <input type="checkbox" checked={sources.includes(id)} onChange={() => toggleSource(id)} />
              {SOURCE_CATALOG[id].label}
            </label>
          ))}
        </div>
        {sources.length === 0 && <p className="mt-1 text-xs text-red-700">Pick at least one source.</p>}
      </fieldset>

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>Try:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setQuery(example)}
            className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700 hover:bg-slate-200"
          >
            {example}
          </button>
        ))}
      </div>
    </form>
  );
}
