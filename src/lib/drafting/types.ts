import type { DraftRequest } from "../api-schemas";

/** Anything that can turn a post into a suggested reply. Claude is one implementation. */
export interface Drafter {
  draft(request: DraftRequest, options?: { signal?: AbortSignal }): Promise<string>;
}
