import type { Post } from "./types";

/**
 * Public hashtags are noisy: real searches return adult spam and copy-pasted
 * ads next to genuine posts. These are hard filters (posts are dropped, not
 * just ranked low) because showing an adult post to a sales agent, or drafting
 * a friendly reply to it, is never acceptable.
 */
const UNSUITABLE =
  // No word boundary on the first group: spammers glue words into hashtags
  // like #pregnantporn. The second group needs boundaries to spare "Milford".
  /porn|nsfw|onlyfans|horny|slut|\b(?:milf|xxx|nude\w*|erotic\w*|fetish\w*)\b/i;

/**
 * NFKC folds look-alike characters ("𝕊𝕥𝕖𝕗", full-width letters) back to plain
 * ones, so spam cannot dodge the filters and rules with fancy Unicode.
 */
export const normalizeText = (text: string): string => text.normalize("NFKC");

export const isSuitable = (post: Post): boolean => !UNSUITABLE.test(normalizeText(post.text));

/** Replying to a months-old post is not a genuine conversation, so old posts are dropped. */
export const MAX_AGE_DAYS = 14;

/** `now` is a parameter so callers (and tests) control the clock. Unparseable dates count as stale. */
export const isFresh = (post: Post, now: number): boolean =>
  now - Date.parse(post.createdAt) <= MAX_AGE_DAYS * 86_400_000;

/** Same words, same key: catches the identical ad posted ten times. */
export const duplicateKey = (post: Post): string =>
  normalizeText(post.text).toLowerCase().replace(/\s+/g, " ").trim();
