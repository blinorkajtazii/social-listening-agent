"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SearchResponse, SourceId } from "@/lib/types";
import { errorMessage, fetchLeads } from "./api";

export type SearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; response: SearchResponse }
  | { status: "error"; message: string };

/**
 * Owns the search request lifecycle. The latest search always wins: starting a
 * new one (or unmounting) aborts the previous request, and an aborted request
 * can never overwrite newer results.
 */
export function useLeadSearch() {
  const [state, setState] = useState<SearchState>({ status: "idle" });
  const controllerRef = useRef<AbortController | null>(null);

  const search = useCallback(async (query: string, sources: SourceId[]) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setState({ status: "loading" });
    try {
      const response = await fetchLeads(query, sources, controller.signal);
      if (!controller.signal.aborted) setState({ status: "success", response });
    } catch (error) {
      if (!controller.signal.aborted) setState({ status: "error", message: errorMessage(error) });
    }
  }, []);

  useEffect(() => () => controllerRef.current?.abort(), []);

  return { state, search };
}
