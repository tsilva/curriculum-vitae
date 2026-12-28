# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This repository contains a detailed professional CV/resume along with an interactive cyberpunk-themed web application that presents the CV data. The CV is intentionally verbose and detailed, designed to be processed by Large Language Models rather than read linearly. It documents 20+ years of software engineering experience across 60+ projects.

## Repository Structure

```
.
├── data/                   # SOURCE OF TRUTH for all CV content
│   ├── tldr.md             # TLDR section (plain markdown, no frontmatter)
│   ├── employers/          # 8 employer files (YAML frontmatter + description)
│   ├── education/          # 2 education files (YAML frontmatter + description)
│   ├── projects/           # 59 project files (YAML frontmatter + narrative)
│   ├── oss/                # 45 OSS project files (YAML frontmatter, optional narrative)
│   └── misc.yaml           # Miscellaneous links (structured-only, no prose)
├── CV.md                   # GENERATED from data/ (do not hand-edit)
├── scripts/
│   ├── lib/
│   │   └── data-utils.ts   # Shared utilities (frontmatter, sorting, YAML)
│   ├── assemble-cv-data.ts # data/ + galleries → web/src/data/cv-data.json
│   ├── generate-cv.ts      # data/ → CV.md
│   ├── fetch-github.ts     # Shared GitHub mapping and hosted collector
│   └── count-technologies.ts # Technology mention analytics
├── web/                    # Next.js cyberpunk-themed web application
│   ├── src/
│   │   ├── app/            # Next.js App Router (layout, page, globals.css)
│   │   ├── components/     # React components (Hero, Nav, ProjectCard, etc.)
│   │   ├── hooks/          # Custom hooks (useScrollReveal)
│   │   ├── types/          # TypeScript interfaces (Project, Employer, CVData)
│   │   ├── lib/            # Data import helpers
│   │   └── data/           # Generated cv-data.json + github-data.json
│   ├── public/             # Static assets (avatar, logo, robots.txt, sitemap)
│   ├── package.json
│   └── next.config.ts      # Static export config (output: export)
└── .git/
```

## Data Architecture (Source of Truth)

The source of truth is the `data/` directory. Each entity (project, employer, education) is a single Markdown file with YAML frontmatter containing metadata and prose content below the `---` fence. This follows the well-established pattern used by Hugo, Jekyll, and Astro.

- **`data/projects/*.md`** — Project files with frontmatter (metadata) + narrative (prose)
- **`data/employers/*.md`** — Employer files with frontmatter (metadata) + description (prose)
- **`data/education/*.md`** — Education files with frontmatter (metadata) + description (prose)
- **`data/oss/*.md`** — OSS project files with frontmatter (metadata), optional narrative (prose)
- **`data/tldr.md`** — Plain markdown (no frontmatter)
- **`data/misc.yaml`** — Miscellaneous links (structured data, no prose)

Sorting is derived from existing data fields (no manual `order` field):
- **Projects**: by `start` descending (newest first), tie-break by `title`
- **Employers**: by start date parsed from `duration` descending (newest first)
- **Education**: by start year parsed from `duration` descending, tie-break by `institution`
- **OSS**: by GitHub activity score (recency + stars from `github-data.json`) descending, tie-break by `name`

Two scripts consume this data:
1. **`scripts/assemble-cv-data.ts`** — Parses frontmatter .md + misc.yaml + gallery scanning → `web/src/data/cv-data.json` (for the web app)
2. **`scripts/generate-cv.ts`** — Parses frontmatter .md + misc.yaml → `CV.md`

Both scripts share common utilities from `scripts/lib/data-utils.ts` (frontmatter parsing, sorting helpers, YAML loading).

### Editing CV Content

To update project/employer/education information:
1. Edit the single file `data/projects/{id}.md` (or `employers/` or `education/`)
2. Metadata goes in YAML frontmatter, prose goes below the `---` fence
3. Run `cd web && pnpm run assemble && pnpm run generate:cv` to regenerate outputs
4. **Do NOT hand-edit CV.md** — it is generated and will be overwritten

### Adding a New Project

1. Create `data/projects/{id}.md` with YAML frontmatter and narrative text:
   ```yaml
   ---
   emoji: "🤖"
   title: Project Name
   tldr: One-line description
   start: "2024"
   client: Client Name
   technologies:
     - React
     - Python
   links: []
   ---

   Project narrative goes here...
   ```
2. Sorting is automatic by `start` year descending (newest first)
3. Run `cd web && pnpm run assemble && pnpm run generate:cv` to update outputs

## Canonical Project Galleries

Project screenshots and media are stored in the `galleries/` directory as canonical optimized versions extracted from Google Photos Takeout.

### Location
```
galleries/                    # Canonical project media (gitignored)
├── help-agent/              # Each project has its own folder
├── block-ide-arcade-maker/
├── byjus-coding-cup/
└── ... (50 total folders)
```

### Naming Scheme
Folders use **kebab-case** derived from project names:
- `Help Agent` → `help-agent`
- `Block IDE - Arcade Maker` → `block-ide-arcade-maker`
- `BYJU's Coding Cup` → `byjus-coding-cup`

### File Format
- **Images**: Converted to WebP format (quality: 85, max 1920×1080px)
- **Videos**: Copied as-is (MP4, MOV, MKV, etc.)
- **Total Size**: ~4.5 GB (678 WebP images + 134 videos across 50 projects)

**Note**: The `galleries/` directory is gitignored as the source of truth remains the Google Photos Takeout backup.

## Cloudflare R2 Gallery Hosting

The galleries can be served from either local files or Cloudflare R2.

### Configuration

Set environment variables in `web/.env` or via command line:

```bash
GALLERY_MODE=r2
R2_PUBLIC_URL=https://curriculum-vitae-r2.tsilva.eu
GALLERY_PUBLIC_URL=/galleries
```

### NPM Scripts

```bash
cd web
pnpm run build:local    # Build with local galleries
pnpm run assemble       # Regenerate cv-data.json from data/
pnpm run generate:cv     # Regenerate CV.md from data/
```

### How It Works

The `scripts/assemble-cv-data.ts` script reads `GALLERY_MODE` and generates cache-tokened gallery URLs:
- **Local mode**: `/galleries/{project}/{filename}`
- **R2 mode** uses direct, per-file SHA-256 URLs on the public R2 domain for Production (`NEXT_R2=true`). Preserve published gallery keys. Register new verified keys in `galleries-manifest.json` and `data/gallery-sha256.json`. Legacy paths redirect to R2.
- Publish showcase media and Next.js bundles via the shared workflow. Update the contract and release pins together. Keep the separately authorized CV refresh pin. See [media delivery](docs/project-showcase.md#production-media).

## Key Commands

### Count Technologies
```bash
cd web
pnpm run stats
```

### Web App Development
```bash
cd web
pnpm install --frozen-lockfile
pnpm run dev              # Start Next.js dev server
pnpm run build            # Assemble + generate CV.md + build static export
pnpm run assemble         # Only regenerate cv-data.json from data/
pnpm run generate:cv      # Only regenerate CV.md from data/
```

### Visual Inspection
Use the `visual-inspection` skill to capture and analyze screenshots of the CV web app:

```bash
# Quick mode (default) - 2 devices for feature development
./.opencode/skills/visual-inspection/screenshot-fullpage.sh

# Full mode - 6 devices for final audits
./.opencode/skills/visual-inspection/screenshot-fullpage.sh --full
```

**Two Modes:**
- **Quick Mode (default)**: Tests 1 desktop (1920x1080) + 1 mobile (390x844)
- **Full Mode (`--full`)**: Tests all 6 device layouts

**When to use:**
- **Quick mode**: After making visual/design changes during development
- **Full mode**: Before committing major changes or releasing

**Important:** Always capture the **full page** to see all sections including Experience, Projects, and Education.

### Data Pipeline
The web app consumes CV data via a build-time pipeline:
1. `pnpm --dir web run fetch:github` fetches public repository data → `web/src/data/github-data.json`; local calls use the public API, while hosted collection retains the original `scripts/fetch-github.ts` flow.
2. `scripts/assemble-cv-data.ts` reads `data/**/*.md` (frontmatter) + `data/misc.yaml` + gallery scanning + github-data.json (for OSS sorting) → `web/src/data/cv-data.json`
3. `scripts/generate-cv.ts` reads the same data → `CV.md`
4. The Next.js app imports cv-data.json at build time for static generation

## Web App Architecture

### Tech Stack
- **Framework**: Next.js 15 (App Router, static export)
- **UI**: React 19 with client-side interactivity
- **Styling**: Tailwind CSS 4 with custom cyberpunk theme
- **Language**: TypeScript 5
- **Fonts**: Orbitron (display), Share Tech Mono (body), Fira Code (mono), Press Start 2P (pixel)
- **Deployment**: Vercel (static HTML/CSS/JS)

### Cyberpunk Theme
The web app uses a distinct cyberpunk/Edgerunners aesthetic:
- **Colors**: Cyan (#00FFF0), Magenta (#FF00AA), Neon Green (#00FF41), Kiroshi accents
- **Effects**: Scanlines, CRT vignette, dot grid background, glitch text animations
- **Components**: ASCII corner brackets on cards, matrix rain background, boot sequence loader
- **Typography**: Retro futuristic monospace fonts

### Key Components
- `Hero.tsx` — Intro section with social links and avatar
- `ProjectCard.tsx` / `ProjectModal.tsx` — Project display with filtering
- `MatrixRain.tsx` — Animated background effect
- `BootSequence.tsx` — Loading animation
- `GlitchText.tsx` — Glitch text effect
- `FilterBar.tsx` — Technology-based project filtering

## Content Architecture

### Frontmatter Schema

Each entity type has specific frontmatter fields:

**Projects** (`data/projects/*.md`):
- `emoji`, `title`, `headingUrl`, `tldr`, `start`, `client`, `location`, `role`, `team`, `platforms`, `technologies[]`, `links[]`

**Employers** (`data/employers/*.md`):
- `emoji`, `name`, `url`, `duration`, `role`, `location`, `projectIds[]`, `links[]`

**Education** (`data/education/*.md`):
- `emoji`, `institution`, `url`, `duration`, `degree`, `grade`, `location`, `links[]`

**OSS** (`data/oss/*.md`):
- `name`, `url`, `description`, `archived` (optional)

### Link Types
Links support three formats:
- **Simple**: `{ label: "...", url: "..." }`
- **With suffix**: `{ label: "...", url: "...", suffix: "(extra text)" }`
- **Grouped**: `{ group: "Parent label:", links: [{ label: "...", url: "..." }] }`

## Important Constraints

### CV.md is Generated
CV.md is generated by `scripts/generate-cv.ts` from `data/`. Do not hand-edit it. Edit the corresponding `data/**/*.md` or `data/misc.yaml` files instead.

### Content Authenticity
- Do not fabricate projects, roles, or technical details
- All project information is historical and should be treated as immutable unless corrected for accuracy

### HTML vs Markdown
The CV uses a mix of Markdown and HTML:
- External links require `<a href="..." target="_blank">`
- Inline formatting uses HTML tags (`<br>`, emphasis)
- This is intentional for rendering control

## Maintenance Workflow

When updating project information:
1. Edit the single file `data/projects/{id}.md` (frontmatter + prose)
2. Run `cd web && pnpm run assemble && pnpm run generate:cv`
3. Commit with descriptive message following existing git history style

## Skills

### readme-generator
Use this skill when authoring or updating exported CV markdown. Edit `data/**/*.md` and `data/misc.yaml`, then run `generate:cv`.

### sentry-setup
Use this skill when enabling, repairing, or validating Sentry in this repository. The canonical slash-command trigger is `/sentry-setup`.

Search Sentry issues for `tsilva/curriculum-vitae` with the shared `Runbox_Sentry_MCP`.

### visual-inspection
**Use this skill to verify visual changes before committing.** Capture screenshots of the CV web app to check layout, styling, and content. Always capture the **full page** to verify all sections render correctly.

### curriculum-vitae_hiring-review
Use this project-level Codex skill when reviewing the CV/site from multiple hiring perspectives to create a private hiring and compensation action report. The skill lives at `.agents/skills/curriculum-vitae_hiring-review/SKILL.md` and writes reports to `.hiring-review/YYYY-MM-DD.md` unless explicitly run in read-only/dry-run mode.

## Runtime boundaries

Keep credentials out of browser
bundles and preserve hosted source-map uploads, Production isolation and delivery.
The optional issue reader needs a separately configured access route.

The public GitHub collector uses no GitHub token and updates only the generated
repository snapshot. Rate limits, malformed/duplicate pages and pagination bounds
fail without replacing existing data. A configured proxy route must fail without
raw-key, cached-token or direct-network fallback. Hosted Linux collection retains
its existing authenticated GitHub CLI workflow.

## Private development log

<!-- private-devlogs:enabled -->
During authorized work on Tynker project history and contribution evidence,
silently record meaningful decisions, setbacks and verified outcomes as they happen.
Follow the sibling checkout's `../private-devlogs/AGENTS.md` from this Git root.
Skip read-only and routine work. If the private checkout is absent, skip capture.
Keep logs out of this project's Git history.
