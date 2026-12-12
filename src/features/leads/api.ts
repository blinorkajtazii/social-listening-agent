import type { ApiErrorBody, DraftResponse, Lead, SearchResponse, SourceId } from "@/lib/types";

/** Thin typed wrapper over fetch. Everything the UI knows about the server is in this file. */
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message = (body as Partial<ApiErrorBody> | null)?.error;
    throw new Error(message ?? `Something went wrong (HTTP ${response.status}).`);
  }
  // The server and client share `@/lib/types`, so this cast is the one trust boundary.
  return body as T;
}

export function fetchLeads(query: string, sources: SourceId[], signal: AbortSignal) {
  const params = new URLSearchParams({ q: query, sources: sources.join(",") });
  return request<SearchResponse>(`/api/search?${params}`, { signal });
}

export function fetchDraft(lead: Lead, signal: AbortSignal) {
  return request<DraftResponse>("/api/draft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // Only what the model needs: no handle, no link.
    body: JSON.stringify({ text: lead.post.text, event: lead.signal?.event ?? null }),
    signal,
  });
}

/** A message that is safe and useful to show in the UI. */
export function errorMessage(error: unknown): string {
  if (error instanceof TypeError) return "Could not reach the server. Check your connection.";
  return error instanceof Error ? error.message : "Something went wrong.";
}
