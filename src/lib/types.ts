/**
 * Domain model shared by the server (route handlers, sources, drafting) and
 * the client (hooks, components). Keep this file free of server-only imports.
 */

export const SOURCE_IDS = ["mastodon", "sample"] as const;
export type SourceId = (typeof SOURCE_IDS)[number];

export const LIFE_EVENTS = ["new-baby", "new-home", "lost-parent", "new-business"] as const;
export type LifeEvent = (typeof LIFE_EVENTS)[number];

/** A public post, normalised so every source looks the same downstream. */
export interface Post {
  /** `${source}:${nativeId}` — unique across sources, used for de-duping and React keys. */
  id: string;
  source: SourceId;
  /** Public handle, e.g. `@jane@mastodon.social`. */
  author: string;
  authorName: string;
  /** Plain text. Never HTML. */
  text: string;
  /** Link to the original post, always http(s). */
  url: string;
  /** ISO 8601. */
  createdAt: string;
  /** The search term that surfaced this post. */
  matchedTerm: string;
}

/** Why we think a post might be a good moment to reach out. */
export interface Signal {
  event: LifeEvent;
  label: string;
  /** 0–100. Transparent heuristic, see `lib/signals.ts`. */
  score: number;
  /** The phrases that triggered the match, shown to the reviewer. */
  evidence: string[];
  /** Grief and similar moments: condolences only, never a pitch. */
  sensitive: boolean;
}

export interface Lead {
  post: Post;
  /** `null` = the post matched the search term but shows no life-event cue. */
  signal: Signal | null;
}

export interface SourceReport {
  source: SourceId;
  label: string;
  status: "ok" | "error";
  /** Posts kept after filtering. */
  count: number;
  /** Posts dropped as adult content, duplicates, or too old. */
  filtered: number;
  message?: string;
}

export interface SearchResponse {
  terms: string[];
  leads: Lead[];
  sources: SourceReport[];
}

export type DraftOrigin = "ai" | "template";

export interface DraftResponse {
  draft: string;
  origin: DraftOrigin;
  /** Human-readable explanation when we had to fall back to a template. */
  note?: string;
}

export interface ApiErrorBody {
  error: string;
}
