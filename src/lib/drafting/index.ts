import type { DraftRequest } from "../api-schemas";
import type { DraftResponse } from "../types";
import { anthropicDrafter } from "./anthropic";
import { templateDraft } from "./template";
import type { Drafter } from "./types";

interface GenerateOptions {
  signal?: AbortSignal;
  /** Injectable for tests. `null` means "no AI available". */
  ai?: Drafter | null;
}

/**
 * Drafting never fails the user: if the AI is not configured, errors, refuses,
 * or times out, they get a safe template instead, labelled as such. Nothing
 * here sends anything anywhere. The result is only ever shown for review.
 */
export async function generateDraft(
  request: DraftRequest,
  { signal, ai = process.env.ANTHROPIC_API_KEY ? anthropicDrafter : null }: GenerateOptions = {},
): Promise<DraftResponse> {
  if (!ai) {
    return {
      draft: templateDraft(request.event),
      origin: "template",
      note: "No ANTHROPIC_API_KEY is set, so this is a template.",
    };
  }

  try {
    return { draft: await ai.draft(request, { signal }), origin: "ai" };
  } catch (error) {
    if (signal?.aborted) throw error; // the caller left; nothing to fall back for
    // Log the reason only, never the post text.
    console.error("[draft] AI drafting failed:", error instanceof Error ? error.message : error);
    return {
      draft: templateDraft(request.event),
      origin: "template",
      note: "AI drafting failed, so this is a template. Try Regenerate.",
    };
  }
}
