import { z } from "zod";
import { LIFE_EVENTS, SOURCE_IDS } from "./types";

/** Boundary validation: route handlers never touch unparsed input. */

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1, "Enter at least one keyword or hashtag.").max(300, "That search is too long."),
  /** Comma-separated source ids; defaults to Mastodon. */
  sources: z
    .string()
    .optional()
    .transform((value) => (value ? value.split(",") : ["mastodon"]))
    .pipe(z.array(z.enum(SOURCE_IDS)).min(1)),
});

/**
 * Deliberately only the post text and detected event. The author's handle is
 * not needed to write a reply, so it never leaves our server for the LLM.
 */
export const draftRequestSchema = z.object({
  text: z.string().trim().min(1, "There is no post text to reply to.").max(2000, "That post is too long."),
  event: z.enum(LIFE_EVENTS).nullable(),
});

export type DraftRequest = z.infer<typeof draftRequestSchema>;
