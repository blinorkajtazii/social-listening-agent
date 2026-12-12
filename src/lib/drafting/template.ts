import type { LifeEvent } from "../types";

const TEMPLATES: Record<LifeEvent, string> = {
  "new-baby":
    "Congratulations, what a special time! If you ever want to talk through how to look after your family's future, I'm happy to share what I know. No pressure at all.",
  "new-home":
    "Congratulations on the new home, that's a huge milestone! If questions come up about protecting it for your family, I'm always happy to chat.",
  "lost-parent":
    "I'm so sorry for your loss. Thinking of you and your family right now.",
  "new-business":
    "Congratulations on taking the leap, that takes real courage! If you ever want to talk about protecting your family while you build this, I'm happy to help.",
};

const GENERIC = "Thanks for sharing this. If a question ever comes up, I'm happy to help.";

/** Used when no API key is set or the model call fails, so the app always works. */
export const templateDraft = (event: LifeEvent | null): string =>
  event ? TEMPLATES[event] : GENERIC;
