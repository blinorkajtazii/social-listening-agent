import { describe, expect, it } from "vitest";
import { duplicateKey, isFresh, isSuitable, normalizeText } from "./filters";
import type { Post } from "./types";

const post = (text: string) => ({ text }) as Post;

describe("isSuitable", () => {
  it("accepts ordinary posts, including words that merely contain a blocked word", () => {
    expect(isSuitable(post("We're expecting our first baby!"))).toBe(true);
    expect(isSuitable(post("Our new home is in Essex"))).toBe(true); // "sex" inside "Essex" is fine
    expect(isSuitable(post("Class of xxxl t-shirts"))).toBe(true);
    expect(isSuitable(post("We moved to Milford last week"))).toBe(true);
  });

  it("rejects adult content, including look-alike Unicode spellings", () => {
    expect(isSuitable(post("check my OnlyFans"))).toBe(false);
    expect(isSuitable(post("#pregnantporn"))).toBe(false);
    expect(isSuitable(post("#pregnantslut #pregnancy"))).toBe(false);
    expect(isSuitable(post("hot #MILF content"))).toBe(false);
    expect(isSuitable(post("𝗣𝗢𝗥𝗡"))).toBe(false);
  });
});

describe("isFresh", () => {
  const NOW = Date.parse("2026-12-12T00:00:00.000Z");
  const posted = (createdAt: string) => ({ createdAt }) as Post;

  it("keeps recent posts and drops ones older than the cutoff", () => {
    expect(isFresh(posted("2026-12-11T00:00:00.000Z"), NOW)).toBe(true);
    expect(isFresh(posted("2026-11-28T00:00:00.000Z"), NOW)).toBe(true); // exactly 14 days
    expect(isFresh(posted("2026-11-27T23:00:00.000Z"), NOW)).toBe(false);
    expect(isFresh(posted("2026-03-01T00:00:00.000Z"), NOW)).toBe(false);
  });

  it("treats an unparseable date as stale rather than trusting it", () => {
    expect(isFresh(posted("not a date"), NOW)).toBe(false);
  });
});

describe("duplicateKey / normalizeText", () => {
  it("ignores case, spacing and Unicode styling", () => {
    expect(duplicateKey(post("Hello   World"))).toBe(duplicateKey(post("  hello world ")));
    expect(normalizeText("ＡＢＣ")).toBe("ABC");
  });
});
