# Project library and reader

Edit [project-showcase.json](../data/project-showcase.json) to change project presentation. Use each [project filename](../data/projects) without the `.md` extension as its ID. Site-only entries such as ScummBench belong in `webProjects` and leave the exported CV and employer history unchanged.

- `libraryOrder` pins cards at the start of the curated grid. Unlisted projects follow by descending year, then title. The first project appears in both the banner and the grid. The slideshow follows the full grid, independent of the legacy `featured` list.
- `overrides` supplies the display name, summary and media for each project. Use `card.name` for a shorter title, `card.category` for a short purpose caption visible at all widths and `detailTechnologies` for display labels supported by the project narrative. Keep the CV and technology tags in the source files.

The grid displays all projects immediately and keeps their order as the banner changes. Select **View project** in the banner or a card to open its demo, narrative, facts, technology lists and links on the page. Switch projects with the previous and next buttons or the desktop sidebar. Media arrows step through the demo and the original gallery in order. **All media** in the project details opens the combined gallery. Close the reader or press Escape inside it to return focus to the grid or banner. A link such as [Crystal Clash](/#project-crystal-clash) opens the reader directly.

Both libraries use one order for the slideshow, cards and reader. A cyan border and level indicator mark the card whose banner video is playing. Opening details adds a check mark for the current tab session. Hovering and autoplay leave the viewed history unchanged. Returning to the grid briefly highlights the last selection and resumes the banner at that entry.

When a grid card opens, its artwork expands into the reader and a playing video preview continues from its current position. Closing the reader reverses the movement when the media is visible. Browsers without View Transitions use a short fade. Reduced motion skips both effects.

The Projects and Open Source banners play muted inline videos when at least 40% of the media area is visible. Each clip plays once, then the banner advances through the slides in order. The last item wraps to the first. A single result stops at the end.

On automatic advance the outgoing clip holds its final frame while the next video starts. The frames crossfade over 460 ms and the banner eases to the new text height. The previous video is removed after the fade, or after two seconds if loading stalls. Manual navigation and reduced motion skip this transition.

Use the play/pause button beside the counter to pause or resume the slideshow. The arrows change slides without clearing a pause. Leaving the viewport or hiding the tab suspends playback. Reduced motion, data saver and blocked autoplay leave the cover and manual play button available.

**View project** or **View repository** opens the inline reader. Its demo loops independently so the story stays open until you choose another item or close it.

## Loading behavior

`pnpm --dir web run build` includes the initial layout styles in the exported homepage. The full stylesheets load in the background and supply the CDN fonts and remaining utilities. Browsers without JavaScript load the original stylesheets directly. Use the build script when testing first paint so the export step runs.

The homepage loads the project, open source and education sections together when visitors approach the projects section or follow a link to one of them. Use `/#projects`, `/#opensource` or `/#education` to test a cold visit directly to that section. Dialogs load on first use.

## Artwork and demos

Store showcase assets in `web/public/showcase/`. Set `card.image` to a ZX Spectrum banner such as `/showcase/card-help-agent.webp`. Scale 238 × 94 artwork to 476 × 188 lossless WebP with nearest-neighbor sampling. Use black and a few normal or bright inks per scene. The palette combines black with all seven nonzero RGB combinations at intensity 205 or 255. Crystal Clash uses a separate 720 × 440 dithered first frame.

Set `image` and `alt` for the full cover and `video` for the silent H.264 demo. Both the grid and the reader's side list use this demo for hover previews. The optional illustrated `card.video` clips are separate assets. Previews start after 220 ms of hover and fade in when ready. They pause on exit and fade back to the artwork over 220 ms. Reduced motion and data saver turn hover previews off by default.

For each demo, include a looping animated WebP named `preview-<project-id>.webp`. It loads only when the browser cannot start video playback promptly. To reproduce the fallback, extract the first five seconds of the demo with FFmpeg using `-t 5 -an -vf fps=10,scale=400:-2` and numbered PNG frames. Pass those frames in order to `img2webp -loop 0 -lossy -m 1 -q 70 -d 100` with the destination set by `-o`.

Run `pnpm --dir web run assemble` and `pnpm --dir web run test:data` to check project IDs and media coverage. Deploy a new build to publish changes.

## Production media

The shared GitHub Actions build sets `NEXT_R2=true`. Next.js uses `cv-<full commit SHA>`
as its build ID so route manifests from different commits have distinct immutable
R2 keys, even when a deployment ID is set. Keep showcase MP4 and WebP files in
`web/public/showcase/` with lowercase letters, digits and hyphens in the basename.
The build hashes the bytes, publishes immutable versions on the CV R2 domain and
redirects previous same-origin paths. Changing a file creates a new URL.

For galleries, upload new bytes under a new key with the correct content type and
`Cache-Control: public, max-age=31536000, immutable`. Verify the stored SHA-256
and public response before adding the filename to `galleries-manifest.json` and
the full object key and lowercase digest to `data/gallery-sha256.json`.
Keep old keys for existing links. Check HTTP 206 and seeking for new videos.

Pin the contract and release together. Retain the approved homepage refresh pin. Authorize the exact refresh
revision and publisher before switching. Preserve the previous release manifest,
publisher revision and purge authorization for rollback. Use a full handoff after
changing delivery configuration. Routine releases verify every object in storage and download the manifest and changed assets from the CDN. Missing release evidence forces a full check. The hosted publisher verifies the exact attempt and checks video ranges. A local watcher can only report status.

## Open source

The Open Source section shares the Projects banner, playback controls, grid and inline reader. The curated tour starts with the `featured` array in [oss-showcase.json](../data/oss-showcase.json) and follows it with the remaining repositories. Use the `captions` map for short purpose labels keyed by GitHub name. Newly discovered repositories fall back to their description or language. Each feature needs the exact GitHub repository name in `repo`, a title, label, summary, alt text and media under `web/public/showcase/`. See ScummWEB for an example. Set `start` to show the original year for a project that predates its GitHub repository. The reader also shows the actual creation and update dates.

The GitHub collector excludes `.github` and `dlab`. To feature a public fork excluded by the sync, set both `forkHomepage` and `start` on its entry. Verify the homepage and the public `tsilva/<repo>` link manually. These forks have cards and readers with their existing media and links. The reader uses `action` for the homepage link and omits unavailable GitHub statistics.

List GitHub names in `pinned` to order entries after the featured set. The grid shows the entire repository catalog and stays in place as playback advances. Missing pins are skipped. Unpinned entries follow by latest update. Repositories without demos play their illustrated clips. Those without media keep their position in manual navigation and skip autoplay.

Cards link directly to GitHub and the public website when available. Choose **View repository** or a card to see the video, description, language, dates, stars, forks and links. A fragment such as [AgentBridge](/#repo-agentbridge) opens that reader directly.

To illustrate a repository card, add its exact GitHub name to `prints` and place a matching `oss-<slug>.webp` and `oss-<slug>.mp4` in `web/public/showcase/`. Lowercase the name and replace each character outside `a-z`, `0-9` and hyphens with a hyphen. For example, `tsilva.eu` uses `oss-tsilva-eu.webp` and `oss-tsilva-eu.mp4`. Use the project card dimensions and playback format above. The grid uses the shared placeholder for newly discovered repositories until their artwork is registered.

Use `homepageOverrides` for public demo URLs when GitHub lists an outdated homepage. Set a repository's override to `null` to hide a sign-in-only demo and keep its GitHub link. These overrides apply to the banner, cards, related sites and `/cv.json` across GitHub data refreshes. Remove an override when the upstream homepage is corrected.

## Experience, sharing and résumé

Employer frontmatter in `data/employers/` accepts `highlights` (an opening sentence followed by optional bullets) and `featuredProjects` (an ordered subset of that employer's `projectIds`). Selecting a timeline card opens its inline reader at `#projects/<employer-id>/<project-id>`. The previous and next controls stay within that company. Closing the reader returns to the filtered grid. **Role highlights** reveals the remaining bullets. **All N projects** links to `#projects/<employer-id>` and limits the slideshow, cards, reader and combined gallery to that employer’s project IDs in library order. A project can belong to both an agency and its client. The banner shows the selected employer. **Back to** scrolls to the employer in the Experience Log from either the reader or grid. The adjacent × clears the filter and returns to `#projects`. Keep the Markdown narrative for the full CV. Use exact, attributed LinkedIn excerpts in `data/recommendations.json`.

The Experience filmstrip follows `featuredProjects` order and uses the library's `card.image`, full `video` demo and `card.summary` from `data/project-showcase.json`. Hover or keyboard focus selects the caption and loads the muted preview on demand. Reduced motion and data saver disable automatic playback. Touch users can tap the play control to preview the demo or tap the artwork or title to open the project. The browser scrolls smoothly to Projects while the reader loads. Visitors who prefer reduced motion get an immediate transition.

Each library item has a public page at `/projects/<project-id>/` or `/oss/<repository-name>/`. Preserve case and trailing slashes. The inline story and repository cards offer these addresses as permalinks. Shared links load the standalone page with its own title, preview and canonical URL. Explicitly featured forks also receive a page.

The hero displays Portugal beside the coordinates. Keep `showHiringCTA` in `web/src/lib/site-config.ts` off to hide the availability announcement. The résumé PDF remains available at its direct URL and is unlinked from the site and `llms.txt`. To update the two-page US Letter résumé, edit `data/resume.json`, the employer highlights or the relevant showcase entries. With Python 3 and ReportLab available, run from the repository root.

```sh
pnpm --dir web run assemble
python3 scripts/generate-resume.py
```

Check both pages, extracted text and links, then include `web/public/Tiago-Silva-Resume.pdf` with the source changes. The normal static build serves the checked-in PDF and needs no Python dependencies.
