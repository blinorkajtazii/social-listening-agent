import { describe, expect, it } from "vitest";
import { countApproved, draftsReducer, type DraftsState } from "./drafts";

const ready: DraftsState = {
  a: { status: "ready", text: "Congrats!", origin: "ai", review: "pending" },
};

describe("draftsReducer", () => {
  it("moves a draft through requested -> received", () => {
    let state = draftsReducer({}, { type: "requested", id: "a" });
    expect(state.a).toEqual({ status: "loading" });

    state = draftsReducer(state, { type: "received", id: "a", draft: { draft: "Hi", origin: "template", note: "n" } });
    expect(state.a).toEqual({ status: "ready", text: "Hi", origin: "template", note: "n", review: "pending" });
  });

  it("records a failure so the card can offer a retry", () => {
    const state = draftsReducer({}, { type: "failed", id: "a", message: "boom" });
    expect(state.a).toEqual({ status: "error", message: "boom" });
  });

  it("regenerating discards the previous draft and its approval", () => {
    const approved = draftsReducer(ready, { type: "reviewed", id: "a", review: "approved" });
    expect(draftsReducer(approved, { type: "requested", id: "a" }).a).toEqual({ status: "loading" });
  });

  it("requires a fresh review after the text is edited", () => {
    const approved = draftsReducer(ready, { type: "reviewed", id: "a", review: "approved" });
    const edited = draftsReducer(approved, { type: "edited", id: "a", text: "Congrats, friend!" });
    expect(edited.a).toMatchObject({ text: "Congrats, friend!", review: "pending" });
  });

  it("ignores edits and reviews for drafts that are not ready", () => {
    const loading: DraftsState = { a: { status: "loading" } };
    expect(draftsReducer(loading, { type: "edited", id: "a", text: "x" })).toBe(loading);
    expect(draftsReducer(loading, { type: "reviewed", id: "a", review: "approved" })).toBe(loading);
    expect(draftsReducer({}, { type: "edited", id: "missing", text: "x" })).toEqual({});
  });

  it("keeps other leads' drafts untouched", () => {
    const two: DraftsState = { ...ready, b: { status: "loading" } };
    const next = draftsReducer(two, { type: "reviewed", id: "a", review: "skipped" });
    expect(next.b).toBe(two.b);
  });
});

describe("countApproved", () => {
  it("counts only approved, ready drafts", () => {
    expect(
      countApproved({
        a: { status: "ready", text: "x", origin: "ai", review: "approved" },
        b: { status: "ready", text: "x", origin: "ai", review: "pending" },
        c: { status: "ready", text: "x", origin: "ai", review: "skipped" },
        d: { status: "loading" },
      }),
    ).toBe(1);
  });
});
