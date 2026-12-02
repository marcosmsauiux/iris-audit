# Iris

Continuous auditing for a set of websites, plus the board where the problems it
finds actually get fixed.

Next.js 16, React 19, TypeScript and Supabase. About 13,700 lines.

## Why it exists

Nobody notices a broken site. A menu link that 404s, a stylesheet that stops
loading, an Instagram profile that was renamed, a hero image that grew to 2 MB:
each of these survives for weeks because looking for them by hand is tedious
and nobody does it twice.

Iris crawls the pages on a schedule, classifies what it finds by how much it
actually hurts, and drops each finding onto a board where it can be triaged,
assigned and closed. The point is not the crawling. The point is that a finding
has somewhere to go, and that a finding which is not worth acting on can be
silenced instead of being ignored forever.

## What it does

1. **Crawls the registered pages** of each site, with a real headless render for
   the pages that need JavaScript to paint.
2. **Checks every link, image, stylesheet, script, video and iframe** it finds,
   following redirects and recording the response time.
3. **Classifies each result by severity**, which is where the judgement lives:
   a broken stylesheet is critical because the page loses its layout, a broken
   script is medium because the page still renders.
4. **Compares against the previous run**, so a problem that comes back is
   flagged as a recurrence rather than appearing as new.
5. **Puts findings on a Kanban board**, with comments, history and suppression
   for the ones that are known and accepted.
6. **Notifies** by Web Push and e-mail digest, on a weekly audit cron and a
   daily project summary.

The design decisions behind each of these are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## The engineering worth reading

### Severity is a judgement, and it is written down

`lib/audit/classifier.ts` is a priority-ordered rule engine, and the order is
load-bearing. A WhatsApp link is evaluated **before** the rule that ignores
social media, because `wa.me` answers 200 for any path: only the shape of the
URL can tell a real number from a typo. Put that rule after the social-media
bail-out and broken contact links become invisible.

The severities encode what actually breaks:

| Finding | Severity | Why |
|---|---|---|
| Stylesheet 4xx or unreachable | critical | the page loses its layout entirely |
| Script 4xx | medium | the page still renders, features degrade |
| 404 on a menu item or the home page | critical | it is on every page |
| 404 on an inner page | medium | reachable, but less exposed |
| 5xx, except 503 | critical | 503 is treated as a geo-block, not a defect |
| Image over 500 KB | low | a cost, not a break |

### The thresholds were tuned against false positives

The numbers in the classifier are not round because they were not guessed. The
slow-response threshold was 3 seconds and flagged healthy pages on busy days,
so it is 5. The redirect-chain threshold was 3 and flagged ordinary marketing
links that go through a shortener, then UTM, then a canonical, so it is 5. Both
values are pinned by tests, so the next change to them has to be deliberate.

### A finding that is not worth acting on can be silenced

Suppressions exist because the alternative is worse. Without them, the same
accepted finding reappears every week, the board stops being trustworthy, and
people stop reading it. A suppressed finding is recorded as a decision, not
lost.

### Recurrence is tracked

A problem that was fixed and came back is marked as recurring rather than
arriving as new. That distinction is what separates "this site has 12 issues"
from "this site keeps breaking in the same place".

### Access is enforced twice, on purpose

`lib/permissions.ts` decides what each person sees in the client and the
server. Row Level Security in Postgres mirrors the same rules, so a request
that bypasses the application and talks to the API directly is refused by the
database.

The model has two layers: five areas that an admin grants individually, and a
workspace scope on top for projects. Admin bypasses both. Everything else
defaults to denied: a permission that was never granted is `undefined`, and
`undefined` is not `true`.

### Scheduled routes sit outside the session middleware, and say why

The cron routes are excluded from the Edge middleware matcher, with the reason
written at the matcher: calling `supabase.auth.getUser()` at the Edge for a
request that has no session was failing and taking the cron down with a 500.
They authenticate themselves instead, with a bearer secret, and fail closed:
with no secret configured the route never runs open.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript |
| Data | Supabase (Postgres, Auth, Row Level Security) |
| Crawling | `cheerio` for parsing, headless render for JS-dependent pages |
| Board | `@dnd-kit` for drag and drop, `recharts` for the charts |
| Notifications | Web Push with VAPID, plus e-mail digests |
| Scheduling | Vercel Cron: weekly audit, daily project summary |
| Tests | Vitest |

## Running it locally

```bash
npm install
cp .env.example .env.local   # fill in the Supabase values
npm run dev
```

The schema lives in `supabase/migrations`. Apply them in order, or run
`_BOOTSTRAP_ALL.sql` on a fresh project. The seed registers four example sites
on `example.com`; a real installation registers its own under `/admin/sites`.

## Layout

```
app/
  (app)/              the authenticated application
  (auth)/             sign in
  api/                24 route handlers, including the two cron entry points
lib/
  audit/
    crawler.ts        orchestrates a run
    classifier.ts     turns a result into a finding, with severity
    link-checker.ts   fetches links and extracts them from HTML
    layout-checker.ts compares the rendered layout against the last run
    render-function.ts headless render for pages that need JavaScript
  permissions.ts      the access model, mirrored by RLS
  projetos/           progress, formatting, API helpers
  notify/             push and digest dispatch
components/           interface, including the Kanban board
supabase/migrations/  schema, RLS policies, seeds
tests/                unit tests for the pure logic
```

## Tests and CI

```bash
npm test          # 68 tests, vitest
npm run lint
npm run typecheck
```

Every push runs lint, typecheck, tests and a production build on two Node
versions, plus a job that fails the build if a secret file or a
credential-shaped string ever becomes tracked.

## Honest status

- **68 tests, all over the pure logic**, not the interface: the classifier with
  its rule ordering and its tuned thresholds, the access model including every
  negative case, project progress, and link extraction. The crawler
  orchestration and the React components have none. That is the next gap worth
  closing, and the crawler is the harder half because it talks to the network.
- **`_BOOTSTRAP_ALL.sql` duplicates the numbered migrations.** It exists so a
  fresh project can be set up in one step, and it has to be kept in sync by
  hand, which is a maintenance cost rather than a feature.
- **A run is self-limited to 240 seconds** inside the crawler, against a route
  that declares 300. Stopping 60 seconds early is what lets the partial result
  be written instead of the platform killing the process mid-write. A large
  site is therefore audited across runs rather than in one pass.
- The example sites in the seed are on `example.com`, which is reserved by
  RFC 2606. No real site from the deployment this was built for is in the
  repository.

## Licence

MIT. See [LICENSE](LICENSE).
