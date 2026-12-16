<p align="center">
  <img src="readme-logo.png" alt="curriculum-vitae markdown logo" width="512"/>
  <br />
  <!-- repo-tagline:start -->
  <strong>👋 Explore my software engineering career and shipped projects 💻</strong>
  <!-- repo-tagline:end -->
</p>

**A software engineer CV and interactive web experience covering 20+ years of work across 60+ shipped projects**

  [Live Site](https://www.tsilva.eu)

curriculum-vitae is the source repository for Tiago Silva's CV. It keeps the long-form professional history in structured Markdown files and publishes it as both a generated `CV.md` and a static Next.js website.

The web app is a cyberpunk-themed CV browser with project filtering, generated data files, remote project galleries, Sentry wiring, and Vercel static export.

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

## Notes

- [Choose the featured slides and library order](docs/project-showcase.md) in `data/project-showcase.json`.
- `data/` is the source of truth for CV content. Edit the relevant file under `data/projects/`, `data/employers/`, `data/education/`, `data/oss/`, `data/tldr.md`, or `data/misc.yaml`.
- `CV.md`, `web/src/data/cv-data.json`, and `web/src/data/github-data.json` are generated outputs. Regenerate them instead of hand-editing them.
- Gallery source data is controlled by `GALLERY_MODE` and `R2_PUBLIC_URL` in `web/.env`; production emits same-origin `/galleries/*?v=<cache-token>` URLs and proxies them to Cloudflare R2.
- Browser metadata uses `NEXT_PUBLIC_SITE_URL`; analytics and Sentry use the variables documented in `web/.env.example`.
- Local builds skip Sentry source-map uploads. Hosted Vercel builds handle uploads.
- The Next.js app is configured for static export with unoptimized images. `vercel.json` sets security/cache headers, redirects `tsilva.eu` to `www.tsilva.eu`, and proxies `/galleries/*` to the R2 gallery host.
- The pnpm workspace uses `pnpm@10.27.0` for the root browser tooling and the web app. Each has a lockfile so the Production builder can install from `web/`.

## Architecture

![curriculum-vitae architecture diagram](./architecture.png)

## License

[MIT](LICENSE)

### Generated duration checks

`pnpm --dir web run test:data` verifies the shared CV duration formatter.
Ongoing roles report elapsed calendar months; completed month-granularity
periods retain inclusive end-month counting. Tenures shorter than a year
report months, and same-month ongoing roles report less than one month.
Both CV.md and the web data are regenerated through their existing scripts.

Production delivery uses the pinned shared GitHub Actions workflow; see [production delivery](docs/production-delivery.md) for scope and recovery.

Production delivery keeps Vercel secret isolation enabled and distinguishes public configuration from private credentials; see [production delivery](docs/production-delivery.md).
