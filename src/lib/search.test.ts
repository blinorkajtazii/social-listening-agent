import { describe, expect, it } from "vitest";
import { describeError, searchLeads } from "./search";
import type { SourceProvider } from "./sources/types";
import type { Post, SourceId } from "./types";

/** A fixed clock keeps the freshness filter deterministic. */
const NOW = Date.parse("2026-12-05T00:00:00.000Z");

const post = (id: string, text: string, createdAt = "2026-12-01T00:00:00.000Z"): Post => ({
  id,
  source: "sample",
  author: "@a@example.social",
  authorName: "A",
  text,
  url: "https://example.social/1",
  createdAt,
  matchedTerm: "x",
});

const provider = (id: SourceId, run: () => Promise<Post[]>): SourceProvider => ({
  id,
  label: id,
  search: run,
});

const returning = (...posts: Post[]) => provider("sample", async () => posts);
const empty = provider("mastodon", async () => []);

const run = (sources: SourceId[], mastodon: SourceProvider, sample: SourceProvider) =>
  searchLeads(["x"], sources, { providers: { mastodon, sample }, now: NOW });

describe("searchLeads", () => {
  it("classifies, ranks the strongest first, and reports each source", async () => {
    const result = await run(
      ["sample"],
      empty,
      returning(post("weak", "nothing relevant"), post("strong", "We're expecting! I'm pregnant")),
    );

    expect(result.leads.map((l) => l.post.id)).toEqual(["strong", "weak"]);
    expect(result.leads[0].signal?.event).toBe("new-baby");
    expect(result.leads[1].signal).toBeNull();
    expect(result.sources).toEqual([{ source: "sample", label: "sample", status: "ok", count: 2, filtered: 0 }]);
  });

  it("keeps working when one source fails and says which one", async () => {
    const failing = provider("mastodon", async () => {
      throw new Error("Mastodon responded with HTTP 503.");
    });
    const result = await run(["mastodon", "sample"], failing, returning(post("a", "We're expecting")));

    expect(result.leads).toHaveLength(1);
    expect(result.sources).toEqual([
      {
        source: "mastodon",
        label: "mastodon",
        status: "error",
        count: 0,
        filtered: 0,
        message: "Mastodon responded with HTTP 503.",
      },
      { source: "sample", label: "sample", status: "ok", count: 1, filtered: 0 },
    ]);
  });

  it("de-duplicates the same post and copy-pasted text under different ids", async () => {
    const result = await run(
      ["sample"],
      empty,
      returning(post("a", "We're expecting!"), post("a", "We're expecting!"), post("b", "  we're   EXPECTING!  ")),
    );
    expect(result.leads).toHaveLength(1);
    expect(result.sources[0]).toMatchObject({ count: 1, filtered: 2 });
  });

  it("drops adult content entirely, and says how many it hid", async () => {
    const result = await run(
      ["sample"],
      empty,
      returning(
        post("ok", "We're expecting!"),
        post("nsfw", "We're expecting #pregnant #milf #onlyfans"),
        post("spam", "#ℙ𝕣𝕖𝕘𝕟𝕒𝕟𝕥 #ℙ𝕠𝕣𝕟 hot pics"), // look-alike letters must not dodge the filter
      ),
    );
    expect(result.leads.map((l) => l.post.id)).toEqual(["ok"]);
    expect(result.sources[0]).toMatchObject({ count: 1, filtered: 2 });
  });

  it("drops posts older than the freshness cutoff", async () => {
    const result = await run(
      ["sample"],
      empty,
      returning(
        post("new", "We're expecting!", "2026-12-04T00:00:00.000Z"),
        post("old", "We're expecting!!", "2026-03-01T00:00:00.000Z"),
      ),
    );
    expect(result.leads.map((l) => l.post.id)).toEqual(["new"]);
    expect(result.sources[0]).toMatchObject({ count: 1, filtered: 1 });
  });

  it("counts a post once across sources", async () => {
    const shared = post("same", "We're expecting!");
    const result = await run(
      ["mastodon", "sample"],
      provider("mastodon", async () => [shared]),
      returning({ ...shared, id: "other-id" }),
    );
    expect(result.leads).toHaveLength(1);
  });

  it("returns an empty result (not an error) when nothing matches", async () => {
    const result = await run(["sample"], empty, returning());
    expect(result.leads).toEqual([]);
    expect(result.sources[0].status).toBe("ok");
  });
});

describe("describeError", () => {
  it("explains timeouts in plain language", () => {
    expect(describeError(new DOMException("timed out", "TimeoutError"))).toMatch(/too long/i);
  });

  it("does not leak raw validation errors", async () => {
    const { z } = await import("zod");
    const zodError = z.array(z.string()).safeParse(1).error;
    expect(describeError(zodError)).toBe("Unexpected response from the source.");
  });

  it("handles non-Error throws", () => {
    expect(describeError("boom")).toBe("Unexpected response from the source.");
  });
});
