# Choose featured projects and library order

Edit the two lists at the top of [project-showcase.json](../data/project-showcase.json). Use each project's [Markdown filename](../data/projects) without the `.md` extension, or an ID from `webProjects` in the same JSON file.

- **`featured`** controls the slides from left to right. The first entry opens by default. A single ID shows a static feature. An empty list hides the slideshow.
- **`libraryOrder`** pins projects to the front of the Curated view in the order listed. Include as many or as few as you like. Unlisted projects follow in descending year order, with ties sorted by title. The Newest view ignores these pins.

With multiple featured projects, the counter and clickable segments follow the order of `featured`. Hover over a segment or focus it with the keyboard to see the project's short name or title. The strip scrolls horizontally to keep each target large enough to tap. Tab into the strip to pause rotation, then use Left and Right to select a slide or Home and End to jump to the first and last slides.

For example, to open with Help Agent and make Lynker the only pinned card, replace just those two fields and keep the rest of the file intact.

```json
{
  "featured": ["help-agent", "byjus-coding-cup", "scummbench"],
  "libraryOrder": ["lynker"]
}
```

An ID can appear in both lists. A project always remains in the library, even when featured. Topic and technology filters keep the selected order. The full gallery retains its original media order.

## Loading behavior

`pnpm --dir web run build` includes the initial layout styles in the exported homepage. The full stylesheets load in the background and supply the CDN fonts and remaining utilities. Browsers without JavaScript load the original stylesheets directly. Use the build script when testing first paint so the export step runs.

The homepage loads the project, open source and education sections together when visitors approach the projects section or follow a link to one of them. Use `/#projects`, `/#opensource` or `/#education` to test a cold visit directly to that section. Dialogs load on first use.

Both slideshows keep all summaries in the layout so longer text does not move the controls. Each mounts only the current cover and, during visible playback with data saving off, the next cover. Keep this limit when adding slides. Overlapping slides can trigger image downloads even when hidden.

## Optional presentation settings

For games with a status bar along the bottom, set `"layout": "hud"` on the featured entry or project override. Desktop playback controls sit above the status bar. Narrow screens keep the controls beside the video.

Featured slides, library cards and project details show the project’s start year and era. Projects started from 2026 onward display **Post-Agentic Age**. Earlier projects display **Pre-Agentic Age**. The library starts collapsed. Select a card, choose **Jump to**, or use **View project** in the slideshow to expand the selected card. The card includes the narrative, facts, technology list, links and a media player. Use the arrows to browse screenshots and videos in place. The optional gallery shows all media together. Close the story with its close button or Escape while focused inside it. A fragment such as `#project-help-agent` opens that project directly.

Both libraries share one selection. On desktop the selected card occupies two columns and normally spans two rows. Crystal Clash measures its story and reserves additional rows so compact neighbors can continue down the other column. A card in the right column grows to the left. Neighbors fill the available spaces, and closing restores the ordering and keyboard focus. Tablets use the full row and phones expand vertically. Reduced motion skips the transition. Except for Crystal Clash, hover and focus preview the artwork without rearranging cards.

Crystal Clash uses a pixelated first frame in the grid. The poster is a 720 × 440 lossless WebP derived from the first frame of `crystal-clash.mp4` using separate ZX ink colors for the code blocks, logo and characters, with ordered dithering for shading. Hovering over the card with a mouse for one second expands it and starts the muted demo. Moving away sooner cancels the timer. Reduced motion and data saver disable hover activation. Clicking, tapping or pressing Enter starts the demo immediately in the artwork area. The demo and the ordered gallery share that space. Use the overlaid arrows or the Left and Right keys while focused in the viewer. Changing items removes the previous player. Collapse restores the poster.

The full Crystal Clash narrative flows with the page. Its details include platform and technology lists followed by external project links. The optional `detailTechnologies` in the presentation override supplies display labels from the narrative when the source has no technology tags. This leaves the CV export and filters unchanged.

Use `card.name` for a shorter title and `card.summary` for a short plain-text description that fits two lines on desktop. Both apply only to the library. Omit them to reuse the featured text or the project’s title and TLDR.

Library cards use a shared placeholder until their project has a `card` entry in `overrides`. Store pixel art banners as 476 × 188 lossless WebP files in `web/public/showcase/` with the prefix `card-` so the production media pipeline publishes them at versioned URLs. Both libraries use ZX Spectrum-inspired pixel art. Use black and a few normal or bright inks per scene. The full palette combines black with all seven nonzero RGB combinations at intensity 205 or 255. Scale 238 × 94 artwork by a factor of two with nearest-neighbor sampling to preserve pixel edges. The featured slide and gallery keep their own media.

```json
"card": {
  "image": "/showcase/card-crystal-clash.webp",
  "video": "/showcase/card-crystal-clash.mp4"
}
```

Pair each illustration with a silent 476 × 188 H.264 MP4 that opens and closes on the original artwork. The current clips run for 2.5 seconds at 12 fps. Omit `card.video` for a still card.

Clips load on demand and play once on mouse entry or keyboard focus. Leaving the card, moving focus away or reaching the end restores the still. Touch users can tap Play. Reduced motion and data saver suppress automatic playback.

- `overrides` supplies short names, summaries, labels, accent colors and media. A new slide uses its project title, client, summary and first gallery image by default, falling back to a video thumbnail or the project emoji. To customize an image, put the full-resolution cover in `web/public/showcase/` and set `image` to `/showcase/filename.webp` with descriptive `alt` text. Omit `layout` for standard cover cropping.
- For a moving preview, add `"video": "/showcase/filename.mp4"` beside `image`. Use a short silent H.264 clip that shows the interaction within the eight-second slide. The media panel shows its background while playback starts and uses the cover when autoplay is disabled or the clip fails to load. Only the visible, active slide loads a clip. Reduced motion and browser data saver disable automatic video playback. The button on the media controls the preview independently of slide rotation. Remove `video` to return to a still.
- `topics` groups project IDs for the shortcut buttons. A project may belong to multiple topics. Browse all opens the full technology filter.
- `webProjects` holds site-only entries such as ScummBench. These leave generated CV content and employer history unchanged.

The banner fills the media area with each clip. Aim for 18:11 (1440 × 880) and keep important details away from the edges, especially on wider clips. Enlarging the preview shows the entire frame. All slides share rows for the label, title, summary and button, so long text can add space to every slide.

Save and preview with `pnpm dev --port auto`. List changes appear in the development server without regenerating the CV. Run `pnpm --dir web run assemble` to check IDs, duplicate entries and media paths. Deploy a new build to publish changes.

## Production media

The shared GitHub Actions build sets `NEXT_R2=true`. Keep showcase MP4 and WebP files in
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

For a project that predates its GitHub repository, set `"start": "2005"` on the featured entry to display the original year and era. This only affects the banner.

The `featured` array in [oss-showcase.json](../data/oss-showcase.json) controls the OSS banner. Copy the ScummWEB entry for another feature, set `repo` to the exact repository name, and replace the copy and media. Use files in `web/public/showcase/` as described above. The banner gets the year, GitHub link and homepage from the public repository list. The `action` label opens the homepage. Without a homepage, the banner links directly to GitHub.

The banner skips missing repositories. To feature a public fork excluded by the GitHub sync, set both `forkHomepage` and `start` on its entry. Verify the homepage and the public `tsilva/<repo>` link manually. This adds the fork only to the banner. One visible feature hides slideshow navigation, multiple features rotate in list order, and an empty list hides the banner. Sorting and filtering the grid leave the banner unchanged.

The GitHub collector excludes `.github` and `dlab` from the CV catalog on every refresh. GradLab remains listed.

Edit [oss-showcase.json](../data/oss-showcase.json) to change the open source section independently of the hero and library. List GitHub repository names in `pinned` in display order. The first page holds 12 cards. Missing pins are skipped. All other public entries follow by latest update. The **Recently updated** and **Most starred** views ignore pins. Language filters preserve the selected order. Cards keep their direct GitHub and website links. Expand a repository to see dates, stars, forks and its featured summary and demo when available.

To illustrate a repository card, add its exact GitHub name to `prints` and place a matching `oss-<slug>.webp` and `oss-<slug>.mp4` in `web/public/showcase/`. Lowercase the name and replace each character outside `a-z`, `0-9` and hyphens with a hyphen. For example, `tsilva.eu` uses `oss-tsilva-eu.webp` and `oss-tsilva-eu.mp4`. Use the project card dimensions and playback format above. The grid uses the shared placeholder for newly discovered repositories until their artwork is registered.

Use `homepageOverrides` for public demo URLs when GitHub lists an outdated homepage. Set a repository's override to `null` to hide a sign-in-only demo and keep its GitHub link. These overrides apply to the banner, cards, related sites and `/cv.json` across GitHub data refreshes. Remove an override when the upstream homepage is corrected.
