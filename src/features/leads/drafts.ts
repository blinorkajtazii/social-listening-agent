import type { DraftOrigin, DraftResponse } from "@/lib/types";

/** A person must move every draft out of `pending` before it can be used. */
export type Review = "pending" | "approved" | "skipped";

export type DraftState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; text: string; origin: DraftOrigin; note?: string; review: Review };

/** Keyed by `Post.id`. */
export type DraftsState = Record<string, DraftState>;

export type DraftAction =
  | { type: "requested"; id: string }
  | { type: "received"; id: string; draft: DraftResponse }
  | { type: "failed"; id: string; message: string }
  | { type: "edited"; id: string; text: string }
  | { type: "reviewed"; id: string; review: Review };

export function draftsReducer(state: DraftsState, action: DraftAction): DraftsState {
  switch (action.type) {
    case "requested":
      return { ...state, [action.id]: { status: "loading" } };

    case "received":
      return {
        ...state,
        [action.id]: {
          status: "ready",
          text: action.draft.draft,
          origin: action.draft.origin,
          note: action.draft.note,
          review: "pending",
        },
      };

    case "failed":
      return { ...state, [action.id]: { status: "error", message: action.message } };

    case "edited": {
      const current = state[action.id];
      if (current?.status !== "ready") return state;
      // An approval applies to the text that was reviewed. Change it, and it must be reviewed again.
      return { ...state, [action.id]: { ...current, text: action.text, review: "pending" } };
    }

    case "reviewed": {
      const current = state[action.id];
      if (current?.status !== "ready") return state;
      return { ...state, [action.id]: { ...current, review: action.review } };
    }
  }
}

export const countApproved = (drafts: DraftsState): number =>
  Object.values(drafts).filter((d) => d.status === "ready" && d.review === "approved").length;
