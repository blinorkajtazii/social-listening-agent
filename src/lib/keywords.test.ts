import { describe, expect, it } from "vitest";
import { MAX_TERMS, parseKeywords, toHashtag } from "./keywords";

describe("parseKeywords", () => {
  it("splits on commas and new lines, lowercases, and strips leading #", () => {
    expect(parseKeywords("New Baby, #FirstHome\nLost my dad")).toEqual(["new baby", "firsthome", "lost my dad"]);
  });

  it("splits space-separated hashtags", () => {
    expect(parseKeywords("#pregnant #newbaby")).toEqual(["pregnant", "newbaby"]);
    expect(parseKeywords("new baby #pregnant")).toEqual(["new baby", "pregnant"]);
  });

  it("removes duplicates and empty terms", () => {
    expect(parseKeywords("baby, #baby, ,  , BABY")).toEqual(["baby"]);
    expect(parseKeywords("   ")).toEqual([]);
    expect(parseKeywords("#")).toEqual([]);
  });

  it("caps the number of terms and drops oversized ones", () => {
    const many = Array.from({ length: 12 }, (_, i) => `term${i}`).join(",");
    expect(parseKeywords(many)).toHaveLength(MAX_TERMS);
    expect(parseKeywords("x".repeat(200))).toEqual([]);
  });
});

describe("toHashtag", () => {
  it("joins words and drops punctuation", () => {
    expect(toHashtag("new baby")).toBe("newbaby");
    expect(toHashtag("first-home!")).toBe("firsthome");
  });

  it("keeps non-latin letters", () => {
    expect(toHashtag("bebé nuevo")).toBe("bebénuevo");
  });
});
