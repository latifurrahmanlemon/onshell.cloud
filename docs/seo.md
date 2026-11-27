# Search and AI discovery

## Sitemap and feed URLs

- Submit **https://onshell.cloud/sitemap.xml** in Google Search Console. It is a sitemap index.
- **https://onshell.cloud/sitemaps/pages.xml** lists the 18 canonical public pages.
- **https://onshell.cloud/sitemaps/community.xml** lists published guides, real modification dates and share images.
- **https://onshell.cloud/sitemap** is the human-readable directory.
- **https://onshell.cloud/community/feed.xml** is the RSS feed.
- **https://onshell.cloud/robots.txt** advertises the sitemap index.
- **https://onshell.cloud/llms.txt** is an accurate product summary and link directory, not a ranking requirement.

These URLs describe the updated deployment; a Git push does not deploy the server.
The root and public-pages sitemaps do not need the API. The community sitemap
returns a retryable 503 when its API is unavailable instead of falsely reporting
that every article disappeared. Drafts, future articles, filtered result variants
and private account routes are excluded. Static pages omit lastmod when there is
no reliable maintained date; article modification dates come from the database.

## Keyword plan and metadata

`docs/seo-keyword-plan.json` records the research date, query clusters, primary
landing pages and all 100 article keywords, URLs and publication slots.
English-language clusters include browser/web/online SSH, Windows/macOS/Linux
clients, offline SSH, SFTP, authentication/network errors, credential management,
team access, snippets, notebooks and self-hosted operations.

Priorities reflect observed search-result intent and implemented product features.
No Search Console or Keyword Planner volume dataset is connected. The plan does
not claim measured volumes, highest-volume rankings or keyword difficulty. Refine
it with the site's real query and conversion data after launch.

Six focused feature pages cover SFTP, the vault, notebook, snippets, team access
and self-hosting. `apps/web/src/lib/seo.ts` is the public metadata/route registry.
Public pages have distinct titles, descriptions, canonical and social metadata.
Private account pages use explicit noindex rules and do not inherit the home
canonical. Filtered Community searches are noindex/follow. Articles retain
BlogPosting and breadcrumb JSON-LD, publication/modification dates and share images.

The root's false human-authored declaration and global keyword list were removed.
The product summary and desktop copy now describe real protected offline storage,
direct SSH and revocation timing. No fabricated review scores, benchmarks or AI
ranking schema are added. The 100 guides address distinct operational tasks with
short answers, four practical sections and next-step checklists. They were prepared
with AI assistance and checked against repository behavior, not presented as
first-hand benchmarks or a fictitious person's certified advice.

Google guidance reviewed on 28 October 2026:

- https://developers.google.com/search/docs/appearance/ai-features
- https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- https://developers.google.com/search/docs/fundamentals/using-gen-ai-content

The implementation supports crawlable, useful and clearly organized content.
A sitemap, page count or markup does not guarantee ranking, indexing or citations.

## Additional 100-post campaign

Source: `apps/api/prisma/content/community-100.json`.
One-time importer: `yarn community:seed` (dry-run unless `--apply` is supplied).
Marker: `CommunityCampaign.id = onshell-guides-2026-10-100`.

Planned start: **29 October 2026 at 09:00 Bangladesh time**. Another post follows
at 21:00, continuing twice daily for 50 days, through **17 December at 21:00**.
Dates are stored in UTC. If first imported late, the whole campaign starts at
09:00 on the following Bangladesh calendar day, preventing an immediate backlog.
The first import fixes the schedule; later deploys do not shift it.

Preview an optional explicit future Bangladesh morning:

```bash
yarn community:seed --dry-run --start=2026-11-01T09:00:00+06:00
yarn community:seed --apply --start=2026-11-01T09:00:00+06:00
```

The importer atomically writes the marker and posts. It stops on a slug/ID collision
without overwriting content. Reruns are no-ops: admin edits, unpublishing, schedules
and deletions remain intact. Do not delete the marker to force a reimport. Manage
posts in Admin > Community. The original 20 guides remain unchanged. Publication
needs an accurate API clock, no AI API, cron, recurring Codex task or daily build.
An already-open page updates when refreshed.

## Server rollout

Back up MySQL and use the existing PM2 deployment account. API and web must be
updated together. Migration `20261028090000_community_campaign` adds the marker table.

```bash
cd /home/onshell/htdocs/onshell.cloud
set -a && source .env && set +a
git switch dev &&
git pull --ff-only origin dev &&
yarn install --immutable &&
yarn db:generate &&
yarn db:deploy &&
yarn community:seed --dry-run
```

Review the dates, then finish:

```bash
yarn community:seed --apply &&
yarn build &&
pm2 reload ecosystem.config.cjs --update-env
```

Stop on failures. The normal `db:seed` does not replace this content import. Source
JSON alone does not add production posts. See [deployment.md](deployment.md).
Before building production, verify `SITE_URL`, `PUBLIC_BASE_URL` and any explicit
`NEXT_PUBLIC_SITE_URL` use the preferred HTTPS production domain. Public values
are compiled into the web bundle; a local `http://localhost:3000` setting must not
be carried into production. Changing only a runtime setting cannot repair an
already-built client bundle; rebuild and reload after changing the build settings.
Use server-only `COMMUNITY_API_URL` if Next.js needs an internal API origin.
Purge/bypass proxy caches for `/sitemap.xml`, `/sitemaps/*`, `/sitemap`, `/community`,
`/community/*` and `/api/public/community*`, including early article 404s. Ensure
special Nginx sitemap rules let these paths reach Next.js.

## Search Console and verification

1. Verify the preferred domain property through Search Console's DNS workflow.
   If using HTML-tag verification, put only Google's supplied content token in
   `GOOGLE_SITE_VERIFICATION` before building web; never invent a token.
2. Submit the root sitemap index and inspect both child sitemap statuses.
3. Inspect home, a feature page and a published guide using URL Inspection and
   Rich Results Test. Check rendered canonical, title, description and structured data.
4. Confirm Admin > Community has 100 additional posts. With the original 20 still
   present, there will be 120 total; edited/deleted original content stays as managed.
5. Confirm future posts return 404 and remain absent from public index, RSS and
   sitemap until due, then appear without another deployment.
6. Monitor actual queries, indexing, clicks and conversions; revise content and
   internal links from evidence rather than repeatedly adding keyword phrases.
7. Check deployed mobile layout and performance. Use a preferred HTTPS domain and
   configure deliberate alternate-host redirects at the reverse proxy.

Search Console submission and DNS verification require property access. This code
push does not assert that either external action has already happened.

## November: 100 additional guides, immediate publication

`apps/api/prisma/content/community-100-november.json` contains 100 additional
compact troubleshooting guides covering terminal clipboard, SSH, SFTP, notes,
sync, deployment, security and content discovery. All are imported with the same
current publication timestamp: **no daily schedule**. The earlier scheduled
campaign is independent and is not changed. The importer uses its own stable
campaign marker; reruns preserve admin edits and deletions.

Run from the **Onshell** repository root on `dev`, not the RDConnect checkout:

```bash
cd /home/onshell/htdocs/onshell.cloud &&
git switch dev &&
git pull --ff-only origin dev &&
corepack yarn install --immutable &&
corepack yarn db:generate &&
corepack yarn db:deploy &&
corepack yarn community:seed:now --dry-run
```

Then apply and deploy:

```bash
corepack yarn community:seed:now --apply &&
corepack yarn build &&
pm2 reload ecosystem.config.cjs --update-env
```

Direct equivalent from that root: `node scripts/seed-community-now.mjs --apply`.
The campaign-marker migration from the earlier SEO release must be present; this
update adds no further schema migration. Review content in Admin > Community; RSS
and the published sitemap use the same publication gate.
