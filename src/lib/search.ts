import { duplicateKey, isFresh, isSuitable } from "./filters";
import { compareLeads, toLead } from "./signals";
import { providers as defaultProviders } from "./sources";
import type { SourceProvider } from "./sources/types";
import type { Lead, SearchResponse, SourceId, SourceReport } from "./types";

export const PER_TERM_LIMIT = 20;

/** Turns thrown values into a short message that is safe to show to a user. */
export function describeError(error: unknown): string {
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return "The source took too long to respond.";
  }
  if (error instanceof Error && error.name !== "ZodError") return error.message;
  return "Unexpected response from the source.";
}

interface SearchDeps {
  providers?: Record<SourceId, SourceProvider>;
  signal?: AbortSignal;
  /** Injectable clock for the freshness filter. */
  now?: number;
}

/**
 * Queries every selected source in parallel. A failing source never fails the
 * whole search: it is reported in `sources` and the others still return.
 */
export async function searchLeads(
  terms: string[],
  sourceIds: SourceId[],
  { providers = defaultProviders, signal, now = Date.now() }: SearchDeps = {},
): Promise<SearchResponse> {
  const selected = sourceIds.map((id) => providers[id]);
  const settled = await Promise.allSettled(
    selected.map((provider) => provider.search(terms, { limit: PER_TERM_LIMIT, signal })),
  );

  const reports: SourceReport[] = [];
  const leads: Lead[] = [];
  const seen = new Set<string>(); // shared across sources: the same ad on two platforms counts once

  settled.forEach((result, index) => {
    const { id, label } = selected[index];
    if (result.status === "rejected") {
      reports.push({ source: id, label, status: "error", count: 0, filtered: 0, message: describeError(result.reason) });
      return;
    }

    let kept = 0;
    for (const post of result.value) {
      const key = duplicateKey(post); // also removes the same post returned via two hashtags
      if (!isSuitable(post) || !isFresh(post, now) || seen.has(key)) continue;
      seen.add(key);
      leads.push(toLead(post));
      kept++;
    }
    reports.push({ source: id, label, status: "ok", count: kept, filtered: result.value.length - kept });
  });

  return { terms, leads: leads.sort(compareLeads), sources: reports };
}
