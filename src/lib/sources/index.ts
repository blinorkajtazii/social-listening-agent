import type { SourceId } from "../types";
import { createMastodonProvider } from "./mastodon";
import { sampleProvider } from "./sample";
import type { SourceProvider } from "./types";

/** Registering a new platform = one file implementing `SourceProvider` + one line here. */
export const providers: Record<SourceId, SourceProvider> = {
  mastodon: createMastodonProvider(),
  sample: sampleProvider,
};
