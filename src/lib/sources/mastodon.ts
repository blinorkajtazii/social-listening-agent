import { z } from "zod";
import { toHashtag } from "../keywords";
import { htmlToText } from "../text";
import type { Post } from "../types";
import type { SearchOptions, SourceProvider } from "./types";

const DEFAULT_INSTANCE = "https://mastodon.social";
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_PAGE_SIZE = 40; // Mastodon's documented cap for timelines

/** Only the fields we use. Anything else the server sends is ignored. */
const statusSchema = z.object({
  id: z.string(),
  url: z.string().nullish(),
  content: z.string(),
  created_at: z.string(),
  language: z.string().nullish(),
  /** True when the author used a content warning or marked media sensitive. */
  sensitive: z.boolean().default(false),
  reblog: z.unknown(),
  account: z.object({
    acct: z.string(),
    display_name: z.string().default(""),
    bot: z.boolean().default(false),
  }),
});
type MastodonStatus = z.infer<typeof statusSchema>;

/** A federated server can return anything, so never trust `url` blindly. */
function safeHttpUrl(value: string | null | undefined): string | null {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function toPost(status: MastodonStatus, term: string, host: string): Post | null {
  if (status.reblog || status.account.bot) return null; // original posts by people only
  if (status.sensitive) return null; // respect the author's content warning; also drops most adult spam
  if (status.language && status.language !== "en") return null; // target market is the US

  const text = htmlToText(status.content);
  const url = safeHttpUrl(status.url);
  if (!text || !url) return null;

  const { acct, display_name } = status.account;
  return {
    id: `mastodon:${status.id}`,
    source: "mastodon",
    // Local accounts come back without a domain; make the handle unambiguous.
    author: `@${acct.includes("@") ? acct : `${acct}@${host}`}`,
    authorName: display_name || acct,
    text,
    url,
    createdAt: status.created_at,
    matchedTerm: term,
  };
}

interface MastodonOptions {
  instance?: string;
  /** Injectable so tests never touch the network. */
  fetchFn?: typeof fetch;
}

export function createMastodonProvider({
  instance = process.env.MASTODON_INSTANCE ?? DEFAULT_INSTANCE,
  fetchFn = fetch,
}: MastodonOptions = {}): SourceProvider {
  async function fetchTag(base: URL, tag: string, options: SearchOptions): Promise<MastodonStatus[]> {
    const url = new URL(`/api/v1/timelines/tag/${encodeURIComponent(tag)}`, base);
    url.searchParams.set("limit", String(Math.min(options.limit, MAX_PAGE_SIZE)));

    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    const response = await fetchFn(url, {
      headers: { Accept: "application/json" },
      signal: options.signal ? AbortSignal.any([options.signal, timeout]) : timeout,
    });

    if (!response.ok) {
      throw new Error(
        response.status === 429
          ? "Mastodon rate limit reached. Try again in a minute."
          : `Mastodon responded with HTTP ${response.status}.`,
      );
    }

    const items = z.array(z.unknown()).parse(await response.json());
    // One malformed post should not discard the rest of the page.
    return items.flatMap((item) => {
      const parsed = statusSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    });
  }

  return {
    id: "mastodon",
    label: "Mastodon",

    async search(terms, options) {
      const base = new URL(instance);
      const lookups = terms
        .map((term) => ({ term, tag: toHashtag(term) }))
        .filter((lookup) => lookup.tag.length > 0);

      const results = await Promise.allSettled(
        lookups.map(({ tag }) => fetchTag(base, tag, options)),
      );

      // Fail only when every lookup failed; otherwise return what we got.
      const failure = results.find((result) => result.status === "rejected");
      if (failure && results.every((result) => result.status === "rejected")) throw failure.reason;

      return results.flatMap((result, index) =>
        result.status === "fulfilled"
          ? result.value.flatMap((status) => toPost(status, lookups[index].term, base.host) ?? [])
          : [],
      );
    },
  };
}
