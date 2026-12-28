# Editing and building the CV

## Install

```bash
git clone https://github.com/tsilva/curriculum-vitae.git
cd curriculum-vitae
pnpm install --frozen-lockfile
pnpm dev --port auto
```

Open the random localhost URL printed by the dev server.

## Commands

```bash
pnpm --dir web run dev --port auto  # start Next.js on a random available port
pnpm --dir web run build             # assemble data, generate CV.md, and static-export the site
pnpm --dir web run build:local       # build with local gallery URLs
pnpm --dir web run assemble          # regenerate web/src/data/cv-data.json for R2 galleries
pnpm --dir web run assemble:local    # regenerate web data with local gallery URLs
pnpm --dir web run generate:cv       # regenerate CV.md from data/
pnpm --dir web run sync              # fetch GitHub data, assemble web data, and regenerate CV.md
pnpm --dir web run lint              # run ESLint
pnpm --dir web run typecheck         # run TypeScript without emitting files
pnpm --dir web run stats             # count technology mentions
pnpm run smoke                 # run Playwright smoke tests
pnpm run verify                # lint, build, and run smoke tests
```

## Configuration and behavior

- [Choose the featured slides and library order](project-showcase.md) in `data/project-showcase.json`.
- `data/` is the source of truth for CV content. Edit the relevant file under `data/projects/`, `data/employers/`, `data/education/`, `data/oss/`, `data/tldr.md`, or `data/misc.yaml`.
- The centered hero places **My Story** beside **See what I've built**. **My Story** opens a dialog with a prologue (00) and six chapters (01 to 06). Its paragraphs come from the blockquote in `data/tldr.md`. Keep one paragraph per quoted line and update the chapter start indexes in `Backstory.tsx` if you add, remove or reorder paragraphs.
- The Experience Log at `#experience` uses employer dates, highlights and featured projects. Story links to employers close the dialog and jump to their `#employer-{id}` entries.
- `CV.md`, `web/src/data/cv-data.json`, and `web/src/data/github-data.json` are generated outputs. Regenerate them instead of hand-editing them.
- Production serves [gallery and showcase media](project-showcase.md#production-media) and Next.js static assets directly from Cloudflare R2.
- Browser metadata uses `NEXT_PUBLIC_SITE_URL`; analytics and Sentry use the variables documented in `web/.env.example`.
- Hosted builds use the full deployed Git commit for the Sentry release across browser, server and edge. Local builds fall back to the configured release or local commit.
- Local builds skip Sentry source-map uploads. GitHub Actions handles uploads before promotion.
- The Next.js app is configured for static export with unoptimized images. `vercel.json` sets security/cache headers, redirects `tsilva.eu` to `www.tsilva.eu`, and redirects legacy `/galleries/*` links to the R2 gallery host.
- The pnpm workspace uses `pnpm@10.27.0` for the root browser tooling and the web app. Each has a lockfile so the Production builder can install from `web/`.

## Architecture

![curriculum-vitae architecture diagram](../architecture.png)

## Generated duration checks

`pnpm --dir web run test:data` verifies the shared CV duration formatter.
Ongoing roles report elapsed calendar months; completed month-granularity
periods retain inclusive end-month counting. Tenures shorter than a year
report months, and same-month ongoing roles report less than one month.
Both CV.md and the web data are regenerated through their existing scripts.

Production delivery uses the pinned shared GitHub Actions workflow; see [production delivery](production-delivery.md) for scope and recovery.

Production delivery keeps Vercel secret isolation enabled and distinguishes public configuration from private credentials; see [production delivery](production-delivery.md).
