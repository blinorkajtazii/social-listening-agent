import type { SourceId } from "../types";

/** What the UI shows for each source. Safe to import from client code. */
export const SOURCE_CATALOG: Record<
  SourceId,
  { label: string; description: string; defaultOn: boolean }
> = {
  mastodon: {
    label: "Mastodon",
    description: "Public hashtag timelines via the official API (no login). Keywords are searched as hashtags.",
    defaultOn: true,
  },
  sample: {
    label: "Sample data",
    description: "Fictional posts for offline demos. Never real people.",
    defaultOn: false,
  },
};
