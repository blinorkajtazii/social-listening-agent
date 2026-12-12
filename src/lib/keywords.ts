export const MAX_TERMS = 5;
export const MAX_TERM_LENGTH = 60;

/**
 * Every clean, de-duplicated term in whatever the user typed (not capped).
 *
 *   "New baby, #FirstHome\n#pregnant #newbaby"
 *     -> ["new baby", "firsthome", "pregnant", "newbaby"]
 *
 * Terms are separated by commas, new lines, or a space before a `#`.
 */
export function extractTerms(input: string): string[] {
  const terms = new Set<string>();

  for (const segment of input.split(/[,\n]+|\s+(?=#)/)) {
    const term = segment.trim().replace(/^#+/, "").replace(/\s+/g, " ").toLowerCase();
    if (term && term.length <= MAX_TERM_LENGTH) terms.add(term);
  }

  return [...terms];
}

/** The terms we actually search: `extractTerms`, capped at `MAX_TERMS`. */
export const parseKeywords = (input: string): string[] => extractTerms(input).slice(0, MAX_TERMS);

/**
 * Hashtag APIs only understand a single token, so "new baby" becomes "newbaby".
 * Letters and numbers in any language are kept; everything else is dropped.
 */
export function toHashtag(term: string): string {
  return term.replace(/[^\p{L}\p{N}_]/gu, "");
}
