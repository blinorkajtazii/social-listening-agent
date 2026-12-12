# Write-up: Social listening outreach agent

## How I designed it

- **Official public data only, one adapter per source.** The live source is Mastodon's public hashtag timelines: documented, no login, no scraping. Bluesky search returned 403 without an account and Reddit needs approved OAuth, so both are a next step behind a small `SourceProvider` interface. The cost is hashtag-only search and a small audience. A fictional Sample data source keeps the demo working offline.
- **A human gate that is structural.** No code can post or message anyone. A draft stays `pending` until a person clicks **Approve & copy**, and editing it resets the approval.
- **Rules find people, the LLM only writes.** A short rule table scores each post and shows the matched phrases, so every lead is explainable. Claude writes the reply, but it is optional: without a key, a labelled template is used and the app behaves the same.
- **Safety twice.** Hard filters drop adult content, duplicates, content-warned posts and posts older than 14 days. The prompt forbids pitching to grief, prices and promises, and treats post text as untrusted. Only the post text and detected event reach the LLM, never the handle.
- **Fail soft, one Next.js app.** One failing source is reported and the others still return. The API key stays server-side, and types are shared with the UI.

## Where it can go wrong, and how I would catch it

| Risk | What exists today | How I would catch it |
| --- | --- | --- |
| A wrong lead: a business writing as a person, or an ad | Evidence shown on each card; marketing penalties; weak matches hidden | Log approve/skip decisions, hand-label a sample, track precision over time |
| An insensitive or non-compliant draft (grief, promises) | Prompt rules, grief warning, mandatory human approval | An eval set of tricky posts graded against the rules before any prompt change. Today only a fake client is tested |
| A source changes or breaks its API | zod validation, per-source error line in the UI | A scheduled smoke test against the live API with an alert; CI cannot see this |
| Prompt injection inside a post | Post wrapped as untrusted data; nothing can send | Injection cases in the same eval set |
| Privacy or platform-terms problems | Public posts only; handle never sent to the LLM | A compliance review and a retention policy before any real use |

## What I would build with another month

- **A feedback loop:** approve/skip data to measure precision and tune or replace the thresholds, which are my judgment today, perhaps with an LLM re-ranker.
- **More sources and background polling**, with proper OAuth and a review of each platform's terms.
- **Persistence and accountability:** database, accounts, audit log, "already contacted" de-duplication, CRM export, plus auth and rate limiting before deploying, since the draft route spends an LLM key.

## Where AI helped, and where it got things wrong

AI wrote the first pass of nearly all the code and tests, and was fast at scaffolding, regexes and the test matrix. I did not just accept it. I questioned why drafting used an LLM at all and decided to keep it optional. I compared the structure with an earlier project of mine and asked for the tradeoffs, scope and CI sections. I also made the product calls: keep grief posts with a stronger reviewer warning, a 14-day freshness cutoff, a strong-match threshold of 50 to favour precision, and no forced edit before approval. It was wrong in these ways, found by running real data and CI:

- **64 tests passed first time and the product was still wrong.** On live data, realtor ads and an Etsy listing scored as leads and adult spam appeared. I added marketing penalties, hard filters and de-duplication.
- **Its adult-content filter missed `#pregnantporn`**, because a word boundary does not match inside glued hashtags. A test written from live data caught it.
- **A 268-day-old post ranked first.** Hence the freshness cutoff.
- **It disabled the search button while loading,** making its own request cancellation unreachable. I fixed it and tested the race in a browser with a deliberately slow request.
- **It typed the layout with a Next.js generated type,** which CI caught on a clean checkout.
- **I have not seen the live Claude path produce a draft:** it is tested with a fake client, and the template fallback is what ran in manual testing.
