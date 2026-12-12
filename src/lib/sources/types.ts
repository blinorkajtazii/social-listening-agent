import type { Post, SourceId } from "../types";

export interface SearchOptions {
  /** Max posts to fetch per search term. */
  limit: number;
  signal?: AbortSignal;
}

/**
 * The only thing a new platform has to implement. Providers fetch public data
 * through an official API and map it to `Post`; scoring, de-duping, error
 * reporting and the UI are shared and never need to change.
 */
export interface SourceProvider {
  id: SourceId;
  label: string;
  /** Throws when the source cannot be reached; the orchestrator reports it per source. */
  search(terms: string[], options: SearchOptions): Promise<Post[]>;
}
