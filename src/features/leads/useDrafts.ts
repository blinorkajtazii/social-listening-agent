"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import type { Lead } from "@/lib/types";
import { errorMessage, fetchDraft } from "./api";
import { draftsReducer, type Review } from "./drafts";

/**
 * Draft state for every lead, plus the actions a reviewer can take.
 * Each lead has its own in-flight request, so drafting one never blocks another,
 * and re-requesting the same lead cancels the older request.
 */
export function useDrafts() {
  const [drafts, dispatch] = useReducer(draftsReducer, {});
  const controllers = useRef(new Map<string, AbortController>());

  const generate = useCallback(async (lead: Lead) => {
    const id = lead.post.id;
    controllers.current.get(id)?.abort();
    const controller = new AbortController();
    controllers.current.set(id, controller);

    dispatch({ type: "requested", id });
    try {
      const draft = await fetchDraft(lead, controller.signal);
      if (!controller.signal.aborted) dispatch({ type: "received", id, draft });
    } catch (error) {
      if (!controller.signal.aborted) dispatch({ type: "failed", id, message: errorMessage(error) });
    }
  }, []);

  const edit = useCallback((id: string, text: string) => dispatch({ type: "edited", id, text }), []);
  const review = useCallback((id: string, value: Review) => dispatch({ type: "reviewed", id, review: value }), []);

  useEffect(() => {
    const inFlight = controllers.current;
    return () => inFlight.forEach((controller) => controller.abort());
  }, []);

  return { drafts, generate, edit, review };
}
