import { searchQuerySchema } from "@/lib/api-schemas";
import { parseKeywords } from "@/lib/keywords";
import { searchLeads } from "@/lib/search";
import type { ApiErrorBody } from "@/lib/types";

const errorResponse = (error: string, status: number) =>
  Response.json({ error } satisfies ApiErrorBody, { status });

/** GET /api/search?q=new baby,#firsthome&sources=mastodon,sample */
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = searchQuerySchema.safeParse(params);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Invalid search.", 400);
  }

  const terms = parseKeywords(parsed.data.q);
  if (terms.length === 0) return errorResponse("Enter at least one keyword or hashtag.", 400);

  try {
    const result = await searchLeads(terms, [...new Set(parsed.data.sources)], {
      signal: request.signal,
    });
    return Response.json(result);
  } catch (error) {
    console.error("[search] unexpected failure:", error);
    return errorResponse("Search failed. Please try again.", 500);
  }
}
