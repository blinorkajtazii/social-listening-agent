import { draftRequestSchema } from "@/lib/api-schemas";
import { generateDraft } from "@/lib/drafting";
import type { ApiErrorBody } from "@/lib/types";

const errorResponse = (error: string, status: number) =>
  Response.json({ error } satisfies ApiErrorBody, { status });

/**
 * POST /api/draft  { text, event }  ->  { draft, origin, note? }
 * This endpoint only *suggests* text. There is intentionally no endpoint that
 * sends anything to a social platform.
 */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = draftRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Invalid request.", 400);
  }

  try {
    return Response.json(await generateDraft(parsed.data, { signal: request.signal }));
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    console.error("[draft] unexpected failure:", error instanceof Error ? error.message : error);
    return errorResponse("Could not draft a reply. Please try again.", 500);
  }
}
