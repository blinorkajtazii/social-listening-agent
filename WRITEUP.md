# Write-up: Social listening outreach agent

## Decisions I made and why

1. **Public data and official APIs only, one adapter per source.** The live source is Mastodon's public hashtag timelines: documented, no login, no scraping. I checked the alternatives first: Bluesky's search endpoint returns 403 without an account, and Reddit needs an approved OAuth app. Rather than pretend, every source implements one small `SourceProvider` interface, so adding Reddit or Bluesky later is one file. The cost: Mastodon has no keyword search, so keywords become hashtags (`new baby` -> `#newbaby`), and it is a small audience for US insurance. A fictional **Sample data** source keeps the demo working offline.
2. **A human gate that is structural, not a promise.** No code in the repo can post, reply or message anyone. A draft is `pending` until a person clicks **Approve & copy**, and editing an approved draft sends it back to `pending`, because the approval applied to different text.
3. **Rules to find people, an LLM only to write.** Relevance is a short, readable rule table with a score and the matched phrases shown on the card, so a reviewer can see *why* a post is there and I can explain it line by line. It is free, instant and testable. Claude is used where it is genuinely better: writing a warm, specific reply. Safety is enforced twice, in hard filters (adult content, duplicates, content-warned posts, posts older than 14 days are dropped, not ranked low) and in the prompt (no pitch for grief, no prices or promises, post text treated as untrusted data).
4. **Fail soft.** One source failing is reported per source while the others still return. If Claude is unavailable, refuses or times out, the reviewer gets a template labelled as a template. The only data sent to Claude is the post text and detected event, never the handle or link.
5. **One Next.js app.** Route handlers keep the API key on the server and share types with the UI. State is plain hooks and one reducer; no data library was needed for two requests.

## What I would build with another month

- **A feedback loop.** Record which leads agents approve or skip, and use that as labelled data to measure precision and to train or prompt an LLM re-ranker over the rule candidates. Right now the thresholds are my judgment, not measured.
- **More sources** with proper OAuth (Reddit, Bluesky, and a review of each platform's terms), plus saved searches that poll in the background instead of searching on demand.
- **Persistence and accountability:** a database, user accounts, an audit log of who approved what, "already contacted" de-duplication, and export to the CRM.
- **Compliance review** with someone who knows insurance advertising rules per state, opt-out handling, auth and rate limiting on the API (it spends an LLM key), and a proper evaluation set for draft tone.
- **Better person-vs-business detection.** The rules cannot tell "we had a baby at work" from a pottery shop from a parent.

## Where AI helped, and where it got things wrong

AI wrote the first pass of nearly all the code and tests, and it was fast at scaffolding, boilerplate, regexes and the test matrix. I did not just accept its output. I questioned why the drafting step used an LLM at all and decided to keep it optional, so the project runs without a paid key. I compared the structure against an earlier project of mine and asked for the Tech stack, Tradeoffs, Intentionally not implemented and CI sections because they explain my thinking. I also made the product calls myself: keep grief posts but warn the reviewer more strongly, use a 14-day freshness cutoff because replying to older posts is not a genuine conversation, keep the strong-match threshold at 50 to favour precision, and not force an edit before approval because the approval gate already enforces human review. The useful lesson is where it was wrong, and that I only found out by running against real data:

- **The first 64 tests passed on the first run, and the product was still wrong.** They only checked what the AI had imagined. On live Mastodon data, realtor ads and an Etsy listing scored as strong leads, and adult spam appeared in the results. I added marketing penalties, hard filters and text de-duplication.
- **Its adult-content filter missed `#pregnantporn`.** A word-boundary regex does not match inside glued-together hashtags. A test written from the live data caught it.
- **Bluesky looked like an easy keyword-search source and is not.** The public search endpoint returns HTTP 403 without an account, which a quick probe revealed before anything was built on it.
- **It let a post from 268 days ago rank first.** Replying to that is not a genuine conversation, so there is now a 14-day cutoff.
- **It disabled the search button while loading,** which made its own "cancel the old request" logic unreachable. I fixed that and then tested the race in a browser with a deliberately slow first request.
- **It nearly shipped tests that depend on today's date.** The clock is now injected.
- **I have not seen the live Claude path produce a draft** in this repo yet; it is covered by tests with a fake client, and the template fallback is what ran in manual testing.
