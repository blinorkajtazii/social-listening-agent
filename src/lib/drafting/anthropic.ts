import Anthropic from "@anthropic-ai/sdk";
import { buildUserPrompt, SYSTEM_PROMPT } from "./prompt";
import type { Drafter } from "./types";

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-5-5";

export const anthropicDrafter: Drafter = {
  async draft(request, { signal } = {}) {
    // Reads ANTHROPIC_API_KEY from the environment. Created per call so the
    // app boots (and the template fallback works) without any credentials.
    const client = new Anthropic();

    const response = await client.messages.create(
      {
        model: MODEL,
        // Thinking tokens count toward max_tokens; the reply itself is tiny.
        max_tokens: 16_000,
        // A 60-word reply does not need deep reasoning. Opus 5.5 always thinks, so low effort is the cost/latency lever.
        output_config: { effort: "low" },
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: buildUserPrompt(request) }],
      },
      { signal, timeout: 30_000, maxRetries: 1 },
    );

    if (response.stop_reason === "refusal") throw new Error("The model declined to draft a reply.");

    const text = response.content
      .flatMap((block) => (block.type === "text" ? block.text : []))
      .join("")
      .trim();
    if (!text) throw new Error("The model returned an empty reply.");
    return text;
  },
};
