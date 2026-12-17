# Open-source project synchronization

The website imports `web/src/data/github-data.json` at build time. The daily
`Sync CV Data` workflow refreshes it, regenerates the CV and web data, and
opens or updates `codex/automated-cv-sync`. Collection includes all public owned
repositories across pages, then excludes forks, archived repositories and the
profile/CV repositories. The website additionally hides sandbox and template
repositories. Descriptions, languages, stars, homepages and update times come
from GitHub; `data/oss/` remains the curated source for the exported Markdown CV.

## Unattended publication

Install a dedicated GitHub App on **only `tsilva/curriculum-vitae`**, granting:

- Contents: read and write.
- Pull requests: read and write.
- Checks: read.
- Metadata: read (automatic).

Set the public Actions variable `CV_SYNC_APP_CLIENT_ID`. Provision
`CV_SYNC_APP_PRIVATE_KEY` only in Infisical project `cv-sync-automation`,
Production (`prod`), at the root. The pinned publication job reads only that
key through GitHub OIDC. Generation has no access to the reader. Changes
to the caller require updating its digest in the shared delivery registry
and approving the new job revision in Infisical.
Leave automatic merging enabled and retain the repository's required checks.
The workflow refuses to publish without this configuration instead of falling
back to `GITHUB_TOKEN`, whose automated PR runs can require manual approval.

After lint, data tests, collector tests and a build, the workflow mints a
short-lived token restricted to this repository. It opens the generated-data PR
and waits for `Verify / Node and pnpm checks`, `Dependency review / Review dependency changes` and
`scan / Scan committed secrets` to succeed on that exact head SHA. It then requests a normal squash merge, with no
administrator bypass. Unexpected files, branches, forks, changed revisions,
failed checks or a 20-minute wait timeout prevent merging. The token is revoked
when the job ends. The existing main-push CI and [production delivery](production-delivery.md)
publish the merged revision. A successful sync job alone does not prove the
production deployment is ready.

Metadata synchronization preserves the saved gallery version to avoid commits
caused only by a different sync commit hash. Production builds continue to
version gallery assets using the release commit.

To verify setup, dispatch **Sync CV Data** on `main` with `verify_only`
enabled. This checks the data package and installation access, then revokes
the token without publishing. For normal publication, verify the checks
on the generated PR and confirm the merged revision reaches Production.

## Collection and recovery

Run `pnpm --dir web run sync` with the configured public collection route.
Local collection needs no GitHub credential. The REST
client requests 100 records per page and stops at the first short page. A
100-page safety bound, duplicate records or a failure on any page cause failure
without replacing the existing snapshot. A configured credential proxy retains its separate source/runtime approval.

Hosted Linux collection uses GitHub CLI pagination with a 10,000-record safety
bound. Reaching the bound or failing collection fails the workflow while keeping
the saved output. Both routes preserve the existing generated schema and final
update-time/name ordering.

If synchronization fails, repair the named configuration or upstream problem and
rerun the workflow on `main`. If a PR check fails, fix that check; do not bypass
it. If publishing fails after a merge, use the recovery steps in the production
delivery guide. Existing production remains live while a replacement fails.
