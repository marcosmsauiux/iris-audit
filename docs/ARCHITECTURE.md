# Architecture

## The problem this shape solves

Auditing a site is easy to start and hard to keep useful. Three things make it
decay, and the design answers each one:

1. **Noise kills the habit.** A report that lists 200 findings, most of them
   irrelevant, stops being read in a week. So severity is a judgement encoded in
   code, suppressions are first class, and a finding that recurs is labelled as
   such instead of arriving as if it were new.
2. **A finding with nowhere to go is a finding nobody fixes.** The output is not
   a report, it is a card on a board, with an owner, a comment thread and a
   history.
3. **The crawl runs in a serverless function with a budget.** It cannot assume
   it will finish, so it is written to stop cleanly and resume on the next run
   rather than fail.

## An audit run

```mermaid
flowchart TD
  A[POST /api/audit/run] --> B[(audits: status running)]
  B --> C[runAudit]
  C --> D[Load registered URLs]
  D -->|none| E[Complete with a message:<br/>register URLs in /admin/urls]
  D -->|some| F[Load context]
  F --> F1[previous issues: recurrence]
  F --> F2[suppressions: accepted findings]
  F --> F3[expected links: the whitelist]
  F --> F4[layout baseline]
  F --> G{For each URL,<br/>while under the deadline}
  G --> H[Fetch HTML, 8s timeout]
  H --> I[Extract links, images,<br/>styles, scripts, iframes]
  I --> J[Check each one]
  J --> K[classifyLink]
  K --> L[(issues)]
  G -->|deadline reached| M[Stop cleanly,<br/>resume next run]
  L --> N[Kanban board]
```

The frontend does not wait for the run. It gets an `audit_id` back immediately
and polls `GET /api/audit/[id]/status` every two seconds, which is what makes a
50-second crawl survivable in a browser.

## Why the run is deliberately interruptible

`runAudit` takes a deadline and checks it before every URL. When the budget runs
out it marks the run as timed out and stops, rather than being killed mid-write
by the platform. A large site is therefore audited across several runs.

The numbers: the route declares 300 seconds, the crawler stops at 240. That 60
second margin is the point. Without it the platform terminates the function
while results are still being written, and the run produces nothing.

This is a trade: a single pass would be simpler, and would also mean that a site
with many pages never completes an audit at all. Partial progress that is
recorded beats a complete audit that never finishes.

The per-request fetch has its own 8-second timeout and a declared User-Agent, so
a single slow page cannot consume the whole budget and the site owner can
identify the crawler in their logs.

## Classification

`lib/audit/classifier.ts` turns one checked link into zero or one finding. It is
a pure function, which is why it carries most of the test coverage.

### The order of the rules is part of the logic

Rules are evaluated in priority order and the first match wins. Two orderings
matter and are not obvious:

- **WhatsApp is checked before the social-media bail-out.** `wa.me` answers 200
  for any path, so HTTP status tells you nothing: only the URL shape separates a
  real number from a typo. If this rule came after the rule that skips social
  media, a broken contact link would never be reported, and on most of these
  sites the WhatsApp button is the conversion.
- **Resource type is checked before generic status handling.** A 404 on a
  stylesheet is not the same event as a 404 on a page, so the stylesheet rule
  has to win.

### Severity maps to consequence, not to status code

| Finding | Severity | Reasoning |
|---|---|---|
| Stylesheet 4xx or unreachable | critical | the page loses its layout |
| Script 4xx | medium | the page renders, features degrade |
| Video or iframe 4xx | medium | content missing, page intact |
| 404 or 410 on a menu item or home page | critical | present on every page |
| 404 or 410 on an inner page | medium | real, less exposed |
| 5xx | critical | the server is failing |
| 503 | none | treated as a geo-block, not a defect |
| Image over 500 KB | low | a cost, not a break |
| Response over 5s | low | degradation |
| More than 5 redirects | low | smell, rarely a break |

### The thresholds carry their history

Two of them were moved after producing false positives in production, and the
code says so at the line:

- the slow-response threshold was 3 seconds, which flagged healthy pages on busy
  days, and is now 5;
- the redirect-chain threshold was 3, which flagged ordinary marketing links
  that pass through a shortener, then UTM, then a canonical, and is now 5.

Both values are pinned by tests. Changing them again should be a decision, not
a drift.

## Suppressions and recurrence

Two mechanisms keep the board honest over time.

**Suppression** records that a finding was seen and accepted. Without it the
same known item returns on every run, the signal-to-noise ratio collapses and
the board is abandoned. A suppression is a decision with an author, not a
deletion.

**Recurrence** compares the current run against the previous one. A finding that
was closed and came back is tagged, because "this site has twelve issues" and
"this site keeps breaking in the same place" call for different responses.

## Access control, enforced twice

```
browser ──► Next middleware ──► route handler ──► Supabase ──► Postgres RLS
             session + role       permission        anon key      policies
```

`lib/permissions.ts` is the model:

- **Five areas** that an admin grants individually: dashboard, sites, kanban,
  projects, tasks.
- **A workspace scope** on top, for projects only.
- **Admin bypasses both.**
- **Everything else defaults to denied.** A permission that was never granted is
  `undefined`, and the check is `=== true`, so absence never reads as permission.

The same rules are expressed as Row Level Security policies in Postgres, so a
request that skips the application and talks to the Supabase API directly with
the public anon key is refused by the database. The application layer is for
user experience; the database layer is the one that actually enforces.

One detail worth noting in the migrations: migration 008 creates permissive
`select using (true)` policies, and migration 011 **drops each one** before
creating the scoped replacement. That drop is load-bearing. Postgres combines
permissive policies with OR, so leaving the old one in place would have made
every scoped policy decorative.

The service role key, which bypasses RLS entirely, is used in exactly three
places: the route that triggers an audit, the crawler, and the admin client that
both rely on. It is never imported into client code.

## Scheduled runs

Two cron entries: a weekly audit and a daily project summary.

Both routes sit **outside** the Edge middleware matcher, and the matcher says
why at the line: calling `supabase.auth.getUser()` at the Edge for a request
with no session was failing and taking the cron down with a 500. They
authenticate themselves with a bearer secret instead, and fail closed. With no
`CRON_SECRET` configured the route refuses every request rather than running
open, which is the behaviour you want when a deploy forgets an environment
variable.

## Data model

Twenty-one tables, grouped by what they are for:

| Group | Tables |
|---|---|
| Identity and access | `profiles` |
| Sites under audit | `sites`, `site_urls`, `site_expected_links`, `site_url_layout` |
| Audit runs | `audits`, `audit_link_results`, `audit_suppressions` |
| Findings | `issues`, `issue_comments`, `issue_history` |
| Project work | `workspaces`, `projects`, `project_columns`, `tasks`, `subtasks`, `task_comments`, `project_activity`, `project_insights` |
| Notifications | `notification_preferences`, `push_subscriptions` |

`site_expected_links` is the inverse of a finding: it records links that **must**
exist on a page. A missing menu item produces no broken link, because there is
nothing to check, so without an expectation list that class of regression is
invisible.

## Known limits

- **`_BOOTSTRAP_ALL.sql` duplicates the numbered migrations.** It exists so a
  fresh project is one command away, and it has to be kept in sync by hand. It
  is a maintenance cost, not a feature, and the honest fix is generating it.
- **A run is capped at 240 seconds**, against a route that allows 300. Large sites are audited across runs.
- **The crawler has no tests.** It is the component that most needs them and the
  hardest to write them for, because it talks to the network. The pure logic it
  calls is covered; the orchestration is not.
- **The weekly cron audits sites one at a time**, within the same budget, so the
  number of sites a single schedule can cover is bounded.
