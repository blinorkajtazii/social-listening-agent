const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeEntity(entity: string): string | undefined {
  if (entity.startsWith("#")) {
    const isHex = entity[1]?.toLowerCase() === "x";
    const code = Number.parseInt(entity.slice(isHex ? 2 : 1), isHex ? 16 : 10);
    const valid = Number.isInteger(code) && code > 0 && code <= 0x10ffff;
    return valid ? String.fromCodePoint(code) : undefined;
  }
  return NAMED_ENTITIES[entity.toLowerCase()];
}

/**
 * Mastodon returns post bodies as HTML. We only need the words, so strip the
 * tags and decode entities. The result is rendered by React as text (never as
 * HTML), so anything odd that survives this step is escaped, not executed.
 */
export function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => decodeEntity(entity) ?? match)
    .trim();
}
