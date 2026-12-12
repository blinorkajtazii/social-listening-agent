import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as draftPost } from "./draft/route";
import { GET as searchGet } from "./search/route";

afterEach(() => vi.unstubAllEnvs());

const search = (query: string) => searchGet(new Request(`http://localhost/api/search?${query}`));
const draft = (body: unknown) =>
  draftPost(
    new Request("http://localhost/api/draft", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("GET /api/search", () => {
  it("returns ranked leads from the sample source without touching the network", async () => {
    const response = await search("q=newbaby,firsthome&sources=sample");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.terms).toEqual(["newbaby", "firsthome"]);
    expect(body.leads.length).toBeGreaterThan(0);
    expect(body.leads[0].signal.score).toBeGreaterThanOrEqual(body.leads.at(-1).signal?.score ?? 0);
    expect(body.sources).toMatchObject([{ source: "sample", status: "ok" }]);
  });

  it.each([
    ["missing query", ""],
    ["blank query", "q=%20%20"],
    ["only a hash sign", "q=%23"],
    ["unknown source", "q=baby&sources=tiktok"],
    ["oversized query", `q=${"a".repeat(301)}`],
  ])("rejects %s with a 400 and a readable message", async (_name, query) => {
    const response = await search(query);
    expect(response.status).toBe(400);
    expect(typeof (await response.json()).error).toBe("string");
  });
});

describe("POST /api/draft", () => {
  it("returns a template draft when no API key is configured", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const response = await draft({ text: "We just bought our first home", event: "new-home" });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.origin).toBe("template");
    expect(body.draft).toMatch(/home/i);
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["empty text", { text: "  ", event: null }],
    ["unknown event", { text: "hi", event: "won-lottery" }],
    ["oversized text", { text: "a".repeat(2001), event: null }],
    ["missing event", { text: "hi" }],
  ])("rejects %s with a 400", async (_name, body) => {
    const response = await draft(body);
    expect(response.status).toBe(400);
    expect(typeof (await response.json()).error).toBe("string");
  });
});
