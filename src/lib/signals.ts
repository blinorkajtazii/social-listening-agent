import { normalizeText } from "./filters";
import { LIFE_EVENTS, type Lead, type LifeEvent, type Post, type Signal } from "./types";

/**
 * Life-event detection is deliberately a small, readable rule table rather
 * than a model: it is free, instant, deterministic, and every score can be
 * explained to the reviewer through `Signal.evidence`. Swapping in an LLM
 * classifier later only means replacing `classify`.
 */
interface EventRule {
  label: string;
  /** Grief and similar moments: condolences only, never a pitch. */
  sensitive: boolean;
  patterns: RegExp[];
}

/** A `Record`, so adding a `LifeEvent` without writing its rule is a compile error. */
export const EVENT_RULES: Record<LifeEvent, EventRule> = {
  "new-baby": {
    label: "New baby",
    sensitive: false,
    patterns: [
      /\b(?:we're|we are|i'm|i am) (?:expecting|pregnant)\b/i,
      /\bexpecting (?:a|our|my|baby|twins)\b/i,
      /\b(?:just )?(?:had|welcomed|gave birth to) (?:a|our|my) (?:baby|son|daughter|newborn)\b/i,
      /\b(?:our|my) (?:newborn|new baby|first baby|first child)\b/i,
      /\bnew (?:mom|dad|parent)s?\b/i,
      /\b\d+ weeks pregnant\b/i,
    ],
  },
  "new-home": {
    label: "New home",
    sensitive: false,
    patterns: [
      /\b(?:we|i) (?:just )?(?:bought|closed on|purchased) (?:a|our|my)(?: first)?(?: new)? (?:house|home|condo|place)\b/i,
      /\bfirst (?:house|home)\b/i,
      /\b(?:house|home) hunting\b/i,
      /\bkeys in hand\b|\b(?:got|have|received) the keys\b/i,
      /\bmortgage (?:pre-?approval|approved|rates?|paperwork)\b/i,
    ],
  },
  "lost-parent": {
    label: "Lost a parent",
    sensitive: true,
    patterns: [
      /\b(?:lost|losing) (?:my|our) (?:mom|mum|dad|mother|father|parents?)\b/i,
      /\b(?:my|our) (?:mom|mum|dad|mother|father|parent) (?:has )?(?:passed|died)\b/i,
      /\bfuneral (?:for|of) (?:my|our)\b/i,
      /\bgrieving (?:my|our|the loss)\b/i,
    ],
  },
  "new-business": {
    label: "New business",
    sensitive: false,
    patterns: [
      /\b(?:i|we) (?:just )?(?:started|launched|opened|founded) (?:a|my|our)(?: own)?(?: new)? (?:business|company|startup|shop|store|agency|restaurant|bakery|practice)\b/i,
      /\bquit my (?:job|9-to-5|9 to 5)\b/i,
      /\b(?:opening|launching|starting) (?:my|our) (?:own )?(?:business|company|startup|shop|store|bakery|restaurant)\b/i,
      /\bopening day\b/i,
      /\b(?:self-employed|solopreneur)\b/i,
    ],
  },
};

const FIRST_PERSON = /\b(?:i|we|my|our|me)\b/i;

/** Ads and advice-style posts that mention a life event without living it. */
const PROMOTIONAL =
  /\b(?:link in bio|giveaway|discount|promo code|use code|shop now|buy now|dm (?:me|us) for|sponsored|affiliate|\d{1,2}% off|instant download|printable|your (?:first|new|dream)|tips? for|start by|contact us|call us|free consultation|realtors?|learn more|book a (?:call|demo))\b|#ad\b|etsy\.com/i;

const POINTS_PER_MATCH = 40;
const MAX_MATCH_POINTS = 80;
const FIRST_PERSON_BONUS = 20;
const PROMOTIONAL_PENALTY = 40;
const HASHTAG_SPAM_PENALTY = 20;
const HASHTAG_SPAM_THRESHOLD = 5;

/**
 * Leads scoring below this are hidden by default as "weak matches". Set just
 * above a lone phrase match (40) so a post needs a second cue, usually
 * first-person language, to count. Precision matters more than recall here:
 * a wrong lead wastes an agent's time and annoys a stranger.
 */
export const STRONG_SCORE = 50;

const clamp = (value: number) => Math.max(0, Math.min(100, value));

/** Returns the best-matching life event for a post, or `null` when none match. */
export function classify(rawText: string): Signal | null {
  // NFKC folds look-alike letters; then curly apostrophes become straight ones.
  const text = normalizeText(rawText).replace(/[‘’]/g, "'");

  let best: { event: LifeEvent; evidence: string[] } | null = null;
  for (const event of LIFE_EVENTS) {
    const evidence = EVENT_RULES[event].patterns.flatMap((pattern) => text.match(pattern)?.[0] ?? []);
    if (evidence.length > (best?.evidence.length ?? 0)) best = { event, evidence };
  }
  if (!best) return null;

  const hashtagCount = text.match(/#\w+/g)?.length ?? 0;
  const score = clamp(
    Math.min(best.evidence.length * POINTS_PER_MATCH, MAX_MATCH_POINTS) +
      (FIRST_PERSON.test(text) ? FIRST_PERSON_BONUS : 0) -
      (PROMOTIONAL.test(text) ? PROMOTIONAL_PENALTY : 0) -
      (hashtagCount > HASHTAG_SPAM_THRESHOLD ? HASHTAG_SPAM_PENALTY : 0),
  );

  const { label, sensitive } = EVENT_RULES[best.event];
  return { event: best.event, label, score, evidence: best.evidence, sensitive };
}

export const toLead = (post: Post): Lead => ({ post, signal: classify(post.text) });

export const isStrongLead = (lead: Lead): boolean => (lead.signal?.score ?? 0) >= STRONG_SCORE;

/** Best signal first; newest first among equals. */
export function compareLeads(a: Lead, b: Lead): number {
  const byScore = (b.signal?.score ?? -1) - (a.signal?.score ?? -1);
  return byScore !== 0 ? byScore : Date.parse(b.post.createdAt) - Date.parse(a.post.createdAt);
}
