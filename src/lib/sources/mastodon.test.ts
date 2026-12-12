import { describe, expect, it, vi } from "vitest";
import { createMastodonProvider } from "./mastodon";

const status = (overrides: Record<string, unknown> = {}) => ({
  id: "1",
  url: "https://mastodon.example/@jane/1",
  content: "<p>We're expecting! <a class=\"hashtag\">#<span>newbaby</span></a></p>",
  created_at: "2026-12-01T10:00:00.000Z",
  language: "en",
  reblog: null,
  account: { acct: "jane", display_name: "Jane", bot: false },
  ...overrides,
});

const jsonResponse = (body: unknown, init?: ResponseInit) =>
  new Response(JSON.stringify(body), { status: 200, ...init });

function providerWith(handler: (url: URL) => Response | Promise<Response>) {
  const fetchFn = vi.fn(async (input: URL | string) => handler(new URL(input)));
  const provider = createMastodonProvider({
    instance: "https://mastodon.example",
    fetchFn: fetchFn as unknown as typeof fetch,
  });
  return { provider, fetchFn };
}

describe("mastodon provider", () => {
  it("queries the public hashtag timeline, one request per term", async () => {
    const { provider, fetchFn } = providerWith(() => jsonResponse([]));
    await provider.search(["new baby", "firsthome"], { limit: 20 });

    const urls = fetchFn.mock.calls.map(([input]) => new URL(input).pathname);
    expect(urls).toEqual(["/api/v1/timelines/tag/newbaby", "/api/v1/timelines/tag/firsthome"]);
    expect(new URL(fetchFn.mock.calls[0][0]).searchParams.get("limit")).toBe("20");
  });

  it("maps statuses to posts: plain text, full handle, matched term", async () => {
    const { provider } = providerWith(() => jsonResponse([status()]));
    const [post] = await provider.search(["newbaby"], { limit: 20 });

    expect(post).toEqual({
      id: "mastodon:1",
      source: "mastodon",
      author: "@jane@mastodon.example",
      authorName: "Jane",
      text: "We're expecting! #newbaby",
      url: "https://mastodon.example/@jane/1",
      createdAt: "2026-12-01T10:00:00.000Z",
      matchedTerm: "newbaby",
    });
  });

  it("skips boosts, bots, content-warned posts, non-English posts, empty posts, and unsafe or missing links", async () => {
    const { provider } = providerWith(() =>
      jsonResponse([
        status({ id: "boost", reblog: { id: "x" } }),
        status({ id: "bot", account: { acct: "bot", bot: true } }),
        status({ id: "cw", sensitive: true, spoiler_text: "grief" }),
        status({ id: "es", language: "es" }),
        status({ id: "empty", content: "<p></p>" }),
        status({ id: "xss", url: "javascript:alert(1)" }),
        status({ id: "nolink", url: null }),
        status({ id: "ok", language: null }),
      ]),
    );
    const posts = await provider.search(["newbaby"], { limit: 20 });
    expect(posts.map((p) => p.id)).toEqual(["mastodon:ok"]);
  });

  it("ignores malformed items instead of discarding the whole page", async () => {
    const { provider } = providerWith(() =>
      jsonResponse([{ unexpected: true }, null, status({ id: "good" })]),
    );
    expect((await provider.search(["newbaby"], { limit: 20 })).map((p) => p.id)).toEqual(["mastodon:good"]);
  });

  it("returns partial results when only some lookups fail", async () => {
    const { provider } = providerWith((url) =>
      url.pathname.endsWith("/bad") ? new Response("nope", { status: 500 }) : jsonResponse([status()]),
    );
    expect(await provider.search(["bad", "good"], { limit: 20 })).toHaveLength(1);
  });

  it("throws a readable error when every lookup fails", async () => {
    const { provider } = providerWith(() => new Response("slow down", { status: 429 }));
    await expect(provider.search(["a", "b"], { limit: 20 })).rejects.toThrow(/rate limit/i);

    const server = providerWith(() => new Response("boom", { status: 503 }));
    await expect(server.provider.search(["a"], { limit: 20 })).rejects.toThrow("HTTP 503");
  });

  it("rejects when the response is not a list", async () => {
    const { provider } = providerWith(() => jsonResponse({ error: "nope" }));
    await expect(provider.search(["a"], { limit: 20 })).rejects.toThrow();
  });

  it("skips terms that contain no usable characters", async () => {
    const { provider, fetchFn } = providerWith(() => jsonResponse([]));
    expect(await provider.search(["!!!"], { limit: 20 })).toEqual([]);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("passes the caller's abort signal through to fetch", async () => {
    const controller = new AbortController();
    const { provider, fetchFn } = providerWith(() => jsonResponse([]));
    await provider.search(["a"], { limit: 20, signal: controller.signal });

    const init = fetchFn.mock.calls[0] as unknown as [unknown, RequestInit];
    controller.abort();
    expect(init[1].signal?.aborted).toBe(true); // composed signal follows the caller's
  });
});
