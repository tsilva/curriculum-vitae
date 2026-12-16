# Choose featured projects and library order

Edit the two lists at the top of [project-showcase.json](../data/project-showcase.json). Use each project's [Markdown filename](../data/projects) without the `.md` extension, or an ID from `webProjects` in the same JSON file.

- **`featured`** controls the slides from left to right. The first entry opens by default. A single ID shows a static feature. An empty list hides the slideshow.
- **`libraryOrder`** pins projects to the front of the Curated view in the order listed. Include as many or as few as you like. Unlisted projects follow in descending year order, with ties sorted by title. The Newest view ignores these pins.

For example, to open with Help Agent and make Lynker the only pinned card, replace just those two fields and keep the rest of the file intact.

```json
{
  "featured": ["help-agent", "byjus-coding-cup", "scummbench"],
  "libraryOrder": ["lynker"]
}
```

An ID can appear in both lists. A project always remains in the library, even when featured. Topic and technology filters keep the selected order. The full gallery retains its original media order.

## Optional presentation settings

- `overrides` supplies short names, summaries, labels, accent colors and images. A new slide uses its project title, client, summary and first gallery image by default, falling back to a video thumbnail or the project emoji. To customize an image, put the file in `web/public/showcase/` and set `image` to `/showcase/filename.webp` with descriptive `alt` text. Omit `layout` for standard cover cropping.
- `topics` groups project IDs for the shortcut buttons. A project may belong to multiple topics. Browse all opens the full technology filter.
- `webProjects` holds site-only entries such as ScummBench. These leave generated CV content and employer history unchanged.

Save and preview with `pnpm dev --port auto`. List changes appear in the development server without regenerating the CV. Run `pnpm --dir web run assemble` to check IDs, duplicate entries and cover paths. Deploy a new build to publish changes.
