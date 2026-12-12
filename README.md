# Social listening outreach

Enter a few keywords or hashtags. The app finds public posts about big life moments (a new baby, a first home, losing a parent, starting a business), scores how strongly each post suggests one, and drafts a thoughtful reply for each person. **A human reviews every draft; nothing is ever sent automatically.**

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

No setup is required. Optionally copy `.env.example` to `.env.local`:

| Variable | Effect |
| --- | --- |
| `ANTHROPIC_API_KEY` | Drafts are written by Claude. Without it, drafts come from built-in templates and are labelled "Template draft". |
| `ANTHROPIC_MODEL` | Defaults to `claude-opus-5-5`. A smaller model is plenty for a 60-word reply. |
| `MASTODON_INSTANCE` | Which server's public hashtag timelines to read. Defaults to `https://mastodon.social`. |

Offline or demoing? Tick **Sample data** in the Sources box. Those posts are fictional and badged "Sample".

```bash
npm test           # 80+ unit and route tests
npm run typecheck
npm run lint
npm run build
```

## How it works

```
Browser                         Next.js server (route handlers)               Outside world
───────                         ───────────────────────────────               ─────────────
SearchForm ─► useLeadSearch ──► GET /api/search ─► searchLeads ─┬─► Mastodon public hashtag API (GET)
                                                                └─► Sample data (offline)
                                   filters (adult / duplicate / stale) ─► signals (score) ─► rank

LeadCard ─► DraftPanel ───────► POST /api/draft ─► generateDraft ─┬─► Claude (if ANTHROPIC_API_KEY)
  review: edit · approve & copy · skip                            └─► template fallback
```

```
src/
  app/api/search, api/draft   thin route handlers: validate input, call lib, shape the response
  lib/                        all business logic. No React, easy to unit test
    types.ts                  the domain model, shared by server and client
    keywords.ts               "New baby, #FirstHome" -> ["new baby", "firsthome"]
    signals.ts                life-event rules and scoring. A readable table, not a model
    filters.ts                hard filters: adult content, duplicates, posts older than 30 days
    search.ts                 fans out to sources in parallel; one failing source never fails the search
    sources/                  one file per platform, all implementing `SourceProvider`
    drafting/                 prompt, Claude call, template fallback
  features/leads/             the UI: hooks own request state, components only render
```

## Rules this was built around

- **Public data and official APIs only.** The only external reads are Mastodon's documented public hashtag timelines (no login, no scraping). The only other outbound call is to the Anthropic API to write a draft, and it receives the post text and detected event only: no handle, no link.
- **Nothing is sent automatically.** There is no code that posts, replies, or messages anyone on any platform. A draft starts as `pending`; a person must read it, optionally edit it, click **Approve & copy**, then post it themselves. Editing an approved draft makes it `pending` again.
- **Respect the person.** Posts behind a content warning, boosts, bots, adult spam and posts older than 30 days are never shown. Grief posts are flagged "sensitive": the prompt and the template offer condolences only, no pitch.

## Known limits

- Mastodon has no keyword search without a login, so keywords are searched as hashtags (`new baby` becomes `#newbaby`). Mastodon is also a small audience for US life insurance; the `SourceProvider` interface is where Reddit or Bluesky would plug in.
- Scoring is rule-based. It cannot tell a person from a business writing in the first person ("we had a baby at work"). A reviewer sees the matched phrases and decides.
- No database. Review state lives in the page and is lost on refresh.
- No auth or rate limiting on the API routes. Fine for a local demo, required before deploying (they spend an LLM key).

## Adding things

- **A platform:** implement `SourceProvider` in `lib/sources/<name>.ts`, then add its id to `SOURCE_IDS` (`lib/types.ts`), `SOURCE_CATALOG`, and `providers`. TypeScript flags any step you miss.
- **A life event:** add it to `LIFE_EVENTS`, then fix the compile errors: its rule in `signals.ts`, its guidance in `drafting/prompt.ts`, its template in `drafting/template.ts`, and its badge colour in `LeadCard.tsx`.
