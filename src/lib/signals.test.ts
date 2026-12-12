import { describe, expect, it } from "vitest";
import { classify, compareLeads, isStrongLead, STRONG_SCORE } from "./signals";
import type { Lead, Post } from "./types";

describe("classify", () => {
  it.each([
    ["We're expecting! 20 weeks today.", "new-baby"],
    ["Our newborn is 3 days old", "new-baby"],
    ["We just closed on our first house!", "new-home"],
    ["Day 40 of house hunting in Austin", "new-home"],
    ["My dad passed away last week", "lost-parent"],
    ["I quit my job to start my own bakery", "new-business"],
    ["We launched our company today", "new-business"],
  ] as const)("detects %j as %s", (text, event) => {
    expect(classify(text)?.event).toBe(event);
  });

  it("returns null when there is no life-event cue", () => {
    expect(classify("Paint colour ideas for a baby boy's room? #newbaby")).toBeNull();
    expect(classify("")).toBeNull();
  });

  it("handles curly apostrophes from phones and word processors", () => {
    expect(classify("We’re expecting our first!")?.event).toBe("new-baby");
  });

  it("scores personal posts higher than third-person ones", () => {
    const personal = classify("We just closed on our first house")!;
    const impersonal = classify("Tips for a first house purchase")!;
    expect(personal.score).toBeGreaterThan(impersonal.score);
  });

  it("scores more evidence higher, and records it for the reviewer", () => {
    const one = classify("We're expecting")!;
    const two = classify("We're expecting and I'm 20 weeks pregnant")!;
    expect(two.evidence.length).toBeGreaterThan(one.evidence.length);
    expect(two.score).toBeGreaterThan(one.score);
  });

  it("pushes promotional and hashtag-spam posts below the strong threshold", () => {
    const promo = classify("Our newborn sale! Shop now, use code BABY50 #a #b #c #d #e #f")!;
    expect(promo.score).toBeLessThan(STRONG_SCORE);
  });

  it("scores marketing about a life event below the strong threshold (seen in live data)", () => {
    const realtorAd = classify("Thinking about buying your first home in Washington? Start by setting a budget. We can help!")!;
    const etsyListing = classify("Newborn Feeding Sleep Diaper Tracker for New Parents. Instant download https://www.etsy.com/x")!;
    expect(realtorAd.score).toBeLessThan(STRONG_SCORE);
    expect(etsyListing.score).toBeLessThan(STRONG_SCORE);
  });

  it("still scores a genuine first-person post strongly", () => {
    expect(classify("I bought a house! This was such an emotionally taxing experience.")!.score).toBeGreaterThanOrEqual(
      STRONG_SCORE,
    );
  });

  it("sees through look-alike Unicode letters and British spelling", () => {
    expect(classify("𝕎𝕖'𝕣𝕖 𝕖𝕩𝕡𝕖𝕔𝕥𝕚𝕟𝕘!")?.event).toBe("new-baby");
    expect(classify("I lost my mum last week")?.event).toBe("lost-parent");
  });

  it("flags grief as sensitive and nothing else", () => {
    expect(classify("my mom passed away")?.sensitive).toBe(true);
    expect(classify("we're expecting")?.sensitive).toBe(false);
  });

  it("keeps the score within 0-100", () => {
    const score = classify("We're expecting, we're pregnant, our newborn, new mom, 12 weeks pregnant")!.score;
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe("compareLeads", () => {
  const lead = (score: number | null, createdAt: string): Lead => ({
    post: { createdAt } as Post,
    signal: score === null ? null : { score } as Lead["signal"],
  });

  it("sorts by score, then newest first, with unscored leads last", () => {
    const sorted = [
      lead(null, "2026-01-03"),
      lead(60, "2026-01-01"),
      lead(60, "2026-01-02"),
      lead(90, "2026-01-01"),
    ].sort(compareLeads);

    expect(sorted.map((l) => [l.signal?.score ?? null, l.post.createdAt])).toEqual([
      [90, "2026-01-01"],
      [60, "2026-01-02"],
      [60, "2026-01-01"],
      [null, "2026-01-03"],
    ]);
  });

  it("treats leads without a signal as weak", () => {
    expect(isStrongLead(lead(null, "2026-01-01"))).toBe(false);
    expect(isStrongLead(lead(STRONG_SCORE, "2026-01-01"))).toBe(true);
  });
});
