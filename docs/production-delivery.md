# Production delivery

Daily open-source metadata updates reach this pipeline through the
[generated-data sync workflow](oss-sync.md).

A successful `CI` completion for a push to `main` triggers `.github/workflows/production-delivery.yml` through `workflow_run`. After checking which files changed, the workflow calls the shared `broker-cv.yml`, which runs configuration sync and staging after eligibility. After secret scanning, it calls the trusted workflow in public `tsilva/.github`, pinned to a reviewed full commit SHA. The privileged job checks out only the shared implementation, rechecks the same latest main commit's already successful CI, and syncs its fixed Production allowlist. A separate GitHub Actions job builds the exact commit, stages its prebuilt artifact on Vercel, verifies that deployment, then promotes it to production. Vercel's automatic Git deployments remain disabled so they cannot race synchronization.

On main pushes CI scans the exact file snapshot alongside application checks.
The shared eligibility workflow checks CI and compares changes concurrently.
Missing matching snapshot evidence requires a fresh scan before delivery.
Only setup can overlap configuration sync. Production settings, build and
submission require confirmed sync. Artifact processing can start during staging,
but promotion requires matching staged evidence and completed verification.
A failed stage can leave unused immutable artifacts.

Automatic delivery accepts only successful main-push CI from this repository,
for the same SHA as the delivery run and the current head of `main`. The CI
workflow path, immutable repository IDs, run ID and rerun attempt are checked
again against GitHub before secret access. Failed, cancelled, forked, stale or
superseded runs cannot deploy. Manual and secret-change relay dispatches remain
available, but fail immediately if the latest exact-commit CI is not already
successful. CI artifacts and caches are not imported into the trusted sync job.

Infisical remains the source of application secrets. The shared GitHub reader has Viewer access to the assigned production vaults, and the completed rollout requires its server-side OIDC policy to match the exact approved reusable workflow revision, caller repository IDs, owner ID, main branch and Production context. The trusted `apps.json` selects the source vault and destination from the immutable caller repository ID; app files and inputs cannot change that mapping. The reader itself can access all assigned vaults inside the trusted job. The Infisical reader token stays in the trusted job, which sends the allowlisted values only to their configured Production destination. The pinned deployment broker reads `VERCEL_TOKEN` through GitHub OIDC from the isolated `curriculum-vitae-vercel-broker` Infisical project (`prod`, root). Only trusted Vercel operations receive the credential. The build and Cloudflare asset publisher never receive it.

The pinned shared source and [trust contract](https://github.com/tsilva/.github/blob/c262be7b75fe4654c170eb5e13240808a70b9936/.github/actions/production-delivery/README.md) are authoritative. App repositories retain only the pinned caller workflow. Source/destination mappings, credential handling and boundary tests are maintained centrally; no app code executes in the privileged job.

The workflow does not run on pull requests or forks, export `.env` files, upload secret artifacts, delete secret variables, or change preview/development variables. All required source keys and destination targets are checked before writes. Failed CI or sync prevents deployment. Existing production remains live on failure.

Automatic secret-change delivery uses a standalone Cloudflare Worker with a private GitHub App, independent of application deployments. Each vault's signed General webhook is restricted to `prod`, `/`, and `secrets.modified`. The relay receives event metadata and never fetches application secrets. It verifies raw-body HMACs and timestamps, stores pending routing metadata durably, coalesces bursts and retries dispatches during GitHub outages. A per-repository installation token starts only the fixed entry workflow on `main`. The relay endpoint is `https://production-deployment-relay.tsilva-production-delivery.workers.dev/infisical`. Webhook activation and per-app live verification are required before calling the automatic path operational.

Use **Actions → Production delivery → Run workflow → main** to recover after fixing a failed workflow. A relay acknowledgement confirms durable acceptance, and a GitHub dispatch acknowledgement confirms only that the run was accepted. Neither confirms deployment success. There is no polling schedule. Deployment credentials expire after one year and need rotation before expiry.

Native Infisical syncs are disabled after this workflow has successfully replaced them. Rotate the deployment credential in its dedicated Infisical project independently of application keys.

Production delivery classifies public settings through the pinned `configNames` list; all other allowlisted values remain write-only Secrets. Vercel’s Require Separate Values policy stays enabled: real Production secrets must differ from non-production values. Existing variables are updated by their exact Production IDs. A legacy Secret explicitly listed as public configuration is replaced only in Production because Vercel cannot convert it to Config in place; Preview and Development rows are preserved. Provider responses and credential values are never logged. A failed sync holds deployment; rerun delivery after fixing the named key at its source.

## Worker releases

Use [cv-portfolio-cache](../.github/workflows/portfolio-release.yml).

The owner dispatches the pinned application workflow on main after successful push CI. Leave promotion off to build without deployment credentials, verify the artifact and check the active version, bindings and public behavior. Review the source commit, package and module digests, previous version and run attempt. For a separately approved release at the same commit, enable promotion and supply the verified package SHA-256 without its prefix. Keep the prior version for rollback and verify the service after promotion.

The trusted publisher reads only the registered script's Individual Workers Editor key from the dedicated Worker deployment project. The caller cannot select a credential or destination. Manage routes and migrations separately.

## Worker build evidence

Dispatch [Build Worker candidates](../.github/workflows/worker-build.yml) as the owner after push CI passes on the current main commit. The job has read-only GitHub permissions and no deployment credentials. It records the repository, commit, CI run and attempt, build run and attempt, per-file hashes, artifact ID and archive digest. The build uses the committed portfolio data and rejects a generated route list that differs from the sitemap. Check those paths against the published static export before activation.

This workflow stops after packaging. For a separately authorized release, the trusted publisher must independently verify provenance, artifact bytes, active version, compatible rollback and bindings before changing traffic. Record the deployed version and live checks. A successful build alone leaves the Worker unchanged.

## Staging a prebuilt deployment

Use **Actions → Production delivery → Run workflow → main** with **stage_prebuilt** selected to build and verify a Vercel deployment while production domains keep serving the live release. Leave the option clear for a production delivery.

GitHub Actions seals the source maps from the exact Production build and removes them from the prebuilt deployment. The trusted shared upload job reads the central Sentry upload token from Infisical and confirms that Sentry processed the bundle before Production promotion. The build receives only public Sentry configuration.

## Automatic release filtering

CI still runs on `main`. Before automatic delivery, GitHub compares the candidate
with the last confirmed promotion. Changes limited to Markdown in `docs/`,
allowlisted root documents and recognized standalone tests skip deployment.
An explicitly skipped delivery cannot become the comparison baseline.
The check considers both names of a renamed file. Mixed changes, missing history,
divergent commits and comparisons of 300 or more files follow normal delivery.
Manual and secret-change dispatches still require successful CI and bypass this filter.

## Homepage and portfolio cache

The homepage rule covers anonymous HTTPS GET and HEAD requests to `https://www.tsilva.eu/`
without query strings, cookies, authorization, range or framework headers
are eligible. The homepage uses build-time data. Browsers revalidate on
every visit and Cloudflare follows the 24-hour Cloudflare-CDN-Cache-Control
header in web/vercel.json. Include PURGE in the method filter alongside
GET and HEAD so URL invalidation matches the same key. Check any later
bypass rules as well. A missed purge can leave old HTML for up to a day.
Warm the old page, then check the new release before the old entry expires
using the routing checks below.
The separate pinned `refresh-cv.yml` job checks promotion evidence before
purging only the `www.tsilva.eu` hostname. This covers the homepage and
all current and retired portfolio paths. The asset and gallery hosts are
independent. After rollback, purge the same hostname and check the restored
release on the homepage, `/projects/win-atlas/` and `/oss/pokegen/`.

The `cv-portfolio-cache` Worker handles `https://www.tsilva.eu/projects/*`
and `https://www.tsilva.eu/oss/*`. Generate the standalone module from the
same assembled data as the static export. From `web/`, run
`pnpm exec tsx ../scripts/build-portfolio-worker.ts` and use stdout as the
module. Review the exact list against the sitemap before deploying without
bindings, preview URLs or a workers.dev endpoint. Republish when the
portfolio inventory changes. Unknown paths pass through. Remove retired
paths from the Worker before withdrawing the pages. Update registered
verification samples before retiring either sample.

The Worker issues a 308 for an allowlisted slashless path. Only anonymous
canonical HTML with a matching release marker and static asset version can
enter the 24-hour cache. The browser revalidates. Queries, credentials,
ranges and framework requests bypass it. Verify `X-Portfolio-Cache`
and `X-Portfolio-Release` on both collections. Confirm the old HIT before
promotion and a fresh HIT with the new assets afterward. If the verification
fails, detach the two portfolio routes, purge the CV hostname and verify
origin delivery before reverting to a homepage-only workflow.

Lighthouse scores run daily and on manual request. Scheduled checks skip
a deployment that already has a successful audit. Delivery still verifies
the promoted version on every release.

Run `node --test scripts/home-cache.test.mjs scripts/portfolio-cache.test.mjs` to check cache lifetimes and
the refresh job’s production gate.

## Public HTML verification

Production delivery checks Cloudflare's ordered cache rules and the
registered purge targets while staging. Promotion requires a warm HIT on
the canonical homepage and both portfolio samples. After the targeted purge, prefer a cache hit
for the promoted release at the original Cloudflare location before expiry.
If routing changes completely, both browser contexts must return HITs for
that release in two consecutive rounds before expiry. This verifies freshness
at the new edge. A stale response blocks this fallback. The browser revalidates HTML. Query, cookie, authorization
and range requests and Next.js data and router prefetch requests must bypass shared caching.
Anonymous browser GETs with `Sec-Purpose: prefetch` can reuse warm HTML.
Cloudflare can return HTTP 503 for cold prefetches without contacting the origin.
Keep the separate live bundle check enabled.

For a read-only check, run **Production delivery** on main with only
`cache_audit` enabled. The scheduled check runs daily and validates the
last promoted version even after a documentation-only change. Neither
audit publishes or purges. Inspect the cache job summary for the release,
location, cache age and bypass checks. Review provider drift against all
affected hosts before updating the shared policy. Reuse an existing rule
when the scope and exclusions match.

## Early Hints

Keep the public asset origin in the HTML response’s preconnect `Link` header.
Cloudflare can send it in an HTTP 103 response while the page loads. A cached
response may arrive first.

## Project card media

Keep original previews in `assets/legacy-project-cards/` outside the web root.
The card configuration uses `/showcase/` files published by the existing CDN
workflow. Only the fallback SVG belongs in `web/public/project-cards/`.
Run `pnpm --dir web test:data` before publishing a card change.
