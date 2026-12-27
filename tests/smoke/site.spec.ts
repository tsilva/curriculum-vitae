import { expect, test, type Page } from "@playwright/test";
import githubRepos from "../../web/src/data/github-data.json";
import { showHiringCTA } from "../../web/src/lib/site-config";
import cv from "../../web/src/data/cv-data.json";
import showcase from "../../data/project-showcase.json";

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
  "base64"
);

async function routeGalleryRequests(page: Page) {
  await page.route("**/galleries/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;

    if (/\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(pathname)) {
      await route.fulfill({
        status: 200,
        contentType: "video/mp4",
        body: "",
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "image/png",
      body: TINY_PNG,
    });
  });
}

async function routeHostedTelemetry(page: Page) {
  await page.route("**/_vercel/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: "",
    });
  });
}

function trackBrowserIssues(page: Page) {
  const consoleErrors: string[] = [];
  const requestFailures: string[] = [];
  const pageErrors: string[] = [];

  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });

  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  page.on("requestfailed", (request) => {
    const failure = request.failure()?.errorText ?? "unknown error";
    const isAbortedMediaRequest =
      failure === "net::ERR_ABORTED" &&
      request.method() === "GET" &&
      /\.(mp4|mov|m4v|webm|mkv|avi)(?:$|[?#])/i.test(request.url());

    if (isAbortedMediaRequest) return;
    requestFailures.push(`${request.method()} ${request.url()} :: ${failure}`);
  });

  return () => {
    expect(consoleErrors, `Console errors:\n${consoleErrors.join("\n")}`).toEqual([]);
    expect(pageErrors, `Page errors:\n${pageErrors.join("\n")}`).toEqual([]);
    expect(requestFailures, `Request failures:\n${requestFailures.join("\n")}`).toEqual([]);
  };
}

test("the mobile hero renders before the external stylesheets arrive", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/*.css*", async route => {
    await pending;
    await route.continue();
  });
  try {
    await page.goto("/", { waitUntil: "commit" });
    const hero = page.locator("#hero");
    await expect(hero.getByRole("heading", { name: /tiago silva/i })).toBeInViewport();
    await expect(hero).toHaveCSS("align-items", "center");
    await expect(page.locator("body")).toHaveCSS("margin-top", "0px");
  } finally {
    release();
  }
  await page.waitForLoadState("load");
  await expect(page.locator('link[rel="stylesheet"][media="all"]').first()).toBeAttached();
});

test("the hero HUD can pause and respects reduced motion", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const hero = page.locator("#hero");
  const rain = hero.locator("canvas");
  const pause = hero.getByRole("button", { name: "Pause HUD animations" });
  const resume = hero.getByRole("button", { name: "Resume HUD animations" });
  const portrait = hero.getByRole("img", { name: "Tiago Silva" });
  const ringStyles = () => portrait.evaluate((image) =>
    ["::before", "::after"].map((pseudo) => {
      const style = getComputedStyle(image.parentElement!, pseudo);
      return { name: style.animationName, duration: style.animationDuration, state: style.animationPlayState };
    })
  );
  await expect(hero.getByText("KIROSHI OPTICS MK.4")).toBeVisible();
  await expect(hero.getByText("SUBJECT IDENTIFIED")).toBeVisible();
  await expect(rain).toBeVisible();
  const [arcs, ticks] = await ringStyles();
  expect([arcs.name, ticks.name]).not.toContain("none");
  expect(arcs.duration).not.toBe(ticks.duration);
  await pause.click();
  await expect(resume).toBeVisible();
  await expect(hero.locator('[data-running="false"]')).toHaveCount(1);
  expect((await ringStyles()).map((ring) => ring.state)).toEqual(["paused", "paused"]);
  await resume.click();
  await expect(hero.locator('[data-running="true"]')).toHaveCount(1);
  expect((await ringStyles()).map((ring) => ring.state)).toEqual(["running", "running"]);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(rain).toBeHidden();
  await expect(pause).toBeHidden();
  expect((await ringStyles()).map((ring) => ring.name)).toEqual(["none", "none"]);
  await expect(hero.locator('[data-running="false"]')).toHaveCount(1);
  await expect(hero.getByRole("heading", { name: /tiago silva/i })).toBeVisible();
});

const projectsById = new Map([...cv.projects_db, ...showcase.webProjects].map(project => [project.id, project]));

test("the project slideshow and curated library follow independent lists", async ({ page }) => {
  await routeHostedTelemetry(page);
  await routeGalleryRequests(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: /see what I've built/i }).click();
  const section = page.locator("#projects");
  const cards = section.getByRole("button", { name: /^Open details for / });
  for (const [i, id] of showcase.libraryOrder.slice(0, 3).entries()) {
    await expect(cards.nth(i)).toHaveAccessibleName(`Open details for ${projectsById.get(id)!.title}`);
  }
  await section.getByRole("combobox", { name: "Sort project library" }).selectOption("newest");
  const latest = Math.max(...Array.from(projectsById.values(), p => Number(p.start)));
  const names = Array.from(projectsById.values()).filter(p => Number(p.start) === latest).map(p => p.title);
  await expect(cards.first()).toHaveAccessibleName(`Open details for ${names.sort((a, b) => a.localeCompare(b))[0]}`);
  const reel = section.getByRole("region", { name: "Featured projects" });
  await expect(reel).toHaveCount(showcase.featured.length ? 1 : 0);
  if (showcase.featured.length < 2) return;
  await expect(reel.getByRole("button", { name: "Play slideshow" })).toBeVisible();
  await expect(reel.locator('article[aria-hidden="true"] img')).toHaveCount(0);
  const segments = reel.getByRole("group", { name: "Jump to project" }).getByRole("button");
  const total = String(showcase.featured.length).padStart(2, "0");
  await expect(segments).toHaveCount(showcase.featured.length);
  expect(await segments.evaluateAll(buttons => buttons.every(button => {
    const { width, height } = button.getBoundingClientRect();
    return width >= 24 && height >= 24;
  }))).toBe(true);
  await expect(reel.locator('[role="group"] button[tabindex="0"]')).toHaveCount(1);
  await expect(segments.first()).toHaveAttribute("aria-pressed", "true");
  await expect(reel.getByText(`01 / ${total}`, { exact: true })).toBeVisible();
  const firstOverride = showcase.overrides[showcase.featured[0] as keyof typeof showcase.overrides];
  const firstName = firstOverride && "name" in firstOverride
    ? firstOverride.name : projectsById.get(showcase.featured[0])!.title;
  await expect(segments.first()).toHaveAccessibleName(firstName);
  const tooltip = segments.first().getByText(firstName, { exact: true });
  await expect(tooltip).toBeHidden();
  await segments.first().hover();
  await expect(tooltip).toBeVisible();
  if (firstOverride && "video" in firstOverride) {
    const preview = reel.locator("video");
    await expect(reel.getByRole("button", { name: "Play preview" })).toBeVisible();
    await expect(preview).not.toHaveAttribute("src");
    await expect(preview).toHaveJSProperty("paused", true);
    await expect(preview).toHaveJSProperty("muted", true);
    await expect(reel.locator('article[aria-hidden="false"] img')).toBeVisible();
  }
  await segments.last().click();
  await expect(reel.getByText(`${total} / ${total}`, { exact: true })).toBeVisible();
  await segments.last().press("ArrowRight");
  await expect(segments.first()).toHaveAttribute("aria-pressed", "true");
  await expect(segments.first()).toBeFocused();
  await segments.first().press("End");
  await expect(segments.last()).toBeFocused();
  await segments.last().press("Home");
  await expect(segments.first()).toBeFocused();
  await reel.getByRole("button", { name: "Previous project" }).click();
  await expect(segments.last()).toHaveAttribute("aria-pressed", "true");
  await reel.getByRole("button", { name: "Next project" }).click();
  await expect(segments.first()).toHaveAttribute("aria-pressed", "true");
  await reel.getByRole("button", { name: "Enlarge project image" }).click();
  await page.keyboard.press("Escape");
  const open = reel.getByRole("button", { name: "View project" });
  await open.click();
  const first = projectsById.get(showcase.featured[0])!;
  const story = section.getByRole("region", { name: `${first.title} details` });
  await expect(story).toBeFocused();
  await expect(story).toBeInViewport();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(story).toHaveCount(0);
  await expect(section.getByRole("button", { name: `Open details for ${first.title}` })).toBeFocused();
});

test("desktop smoke flow covers inline stories, gallery, and R2 assets", async ({ page }) => {
  await routeHostedTelemetry(page);
  await routeGalleryRequests(page);
  const assertNoBrowserIssues = trackBrowserIssues(page);

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /tiago silva/i })).toBeVisible();
  const hero = page.locator("#hero");
  await expect(hero.getByText(/founding engineer/i)).toContainText("Full-Stack & AI");
  await expect(hero.getByText(/give me a hard problem/i)).toBeVisible();
  await expect(hero.getByRole("listitem")).toHaveText([
    "20+ Years shipping software",
    "10+ yrs Remote for US companies",
    "60+ Projects shipped",
    "100M+ Users served",
  ]);
  const profiles = hero.getByRole("navigation", { name: "Social profiles" });
  const links = profiles.getByRole("link");
  await expect(links).toHaveCount(5);
  expect(await links.evaluateAll((items) => items.map((item) => item.getAttribute("aria-label"))))
    .toEqual(["GitHub", "X", "LinkedIn", "Hugging Face", "YouTube"]);
  await expect(profiles).toHaveCSS("flex-direction", "column");
  const backstory = page.getByRole("region", { name: /backstory/i });
  await expect(backstory).not.toBeInViewport();
  await expect(backstory.getByRole("link", { name: /early symptoms/i })).toHaveAttribute(
    "href", "https://github.com/tsilva/college-cerebro"
  );
  await expect(backstory.getByRole("link", { name: /coding agents/i })).toHaveAttribute(
    "href", "https://github.com/tsilva?tab=repositories"
  );
  const contact = hero.getByRole("link", { name: /let's talk/i });
  const work = hero.getByRole("link", { name: /see what I've built/i });
  if (showHiringCTA) {
    await expect(contact).toHaveAttribute("href", "https://www.linkedin.com/in/engtiagosilva/");
  } else {
    await expect(contact).toHaveCount(0);
    await expect(work).toHaveCSS("font-weight", "600");
  }
  await expect(hero.getByText("Based in Portugal")).toHaveCount(showHiringCTA ? 1 : 0);
  await expect(hero.getByText("Open to remote US roles")).toHaveCount(showHiringCTA ? 1 : 0);
  await expect(work).toHaveAttribute("href", "#projects");
  await expect(page.locator("#projects")).toHaveAttribute("aria-busy", "true");
  await expect(page.locator('img[src*="/showcase/"], img[src*="/project-cards/"]')).toHaveCount(0);
  await work.click();
  await expect(page.locator("section#projects")).toBeInViewport();
  await page.getByRole("combobox", { name: "Sort project library" }).selectOption("newest");

  const projectCard = page.getByRole("button", { name: /open details for help agent/i });
  const story = page.getByRole("region", { name: "Help Agent details" });
  await expect(story).toHaveCount(0);
  await expect(projectCard).toHaveAttribute("aria-expanded", "false");
  await projectCard.press("Enter");
  await expect(story).toBeFocused();
  await expect(story.getByText(/I built the retrieval pipeline/)).toBeVisible();
  await expect(story.getByRole("link", { name: /Help Agent in Parents page/ })).toHaveAttribute("href", "https://www.tynker.com/parents/");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await story.getByRole("button", { name: "Next media for Help Agent" }).click();
  await expect(story.getByText(/^(Video|Image) 1\//)).toBeVisible();
  await story.getByRole("button", { name: "Previous media for Help Agent" }).click();
  await expect(story.getByRole("button", { name: "Play Help Agent demo" })).toBeVisible();
  const galleryTrigger = story.getByRole("button", { name: "Open Help Agent gallery" });
  const galleryResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/galleries/help-agent/") &&
      response.ok()
  );
  await galleryTrigger.click();

  const galleryDialog = page.getByRole("dialog", { name: /help agent/i });
  await expect(galleryDialog).toBeVisible();
  await expect(galleryDialog.getByRole("button", { name: /close help agent gallery/i })).toBeFocused();

  await expect(galleryDialog.locator("img").first()).toBeVisible();
  await expect(galleryDialog.locator("img").first()).toHaveAttribute(
    "src",
    /\/galleries\/help-agent\//
  );
  await galleryResponse;

  await page.keyboard.press("Escape");
  await expect(galleryDialog).toBeHidden();
  await expect(galleryTrigger).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(story).toHaveCount(0);
  await expect(projectCard).toBeFocused();

  const browseAllButton = page.getByRole("button", { name: /browse all/i }).first();
  await browseAllButton.focus();
  await browseAllButton.press("Enter");

  const techBrowser = page.getByRole("dialog", { name: /tech_browser\.exe/i });
  await expect(techBrowser).toBeVisible();
  await expect(techBrowser.getByRole("textbox", { name: /search technologies/i })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(techBrowser).toBeHidden();
  await expect(browseAllButton).toBeFocused();

  assertNoBrowserIssues();
});

test("gallery falls back to inline video previews when thumbnails are unavailable", async ({ page }) => {
  await routeHostedTelemetry(page);
  await routeGalleryRequests(page);
  const assertNoBrowserIssues = trackBrowserIssues(page);

  await page.route("**/*.thumb.webp", async (route) => {
    await route.fulfill({
      status: 404,
      contentType: "text/plain",
      body: "missing thumbnail",
    });
  });

  await page.goto("/#projects");

  await page.getByRole("combobox", { name: "Sort project library" }).selectOption("newest");
  const projectCard = page.getByRole("button", { name: /open details for help agent/i });
  await projectCard.click();
  const story = page.getByRole("region", { name: "Help Agent details" });
  await story.getByRole("button", { name: "Open Help Agent gallery" }).click();

  const galleryDialog = page.getByRole("dialog", { name: /help agent/i });
  await expect(galleryDialog).toBeVisible();

  const videoTile = galleryDialog.locator("button").filter({ hasText: "VIDEO" }).first();
  await expect(videoTile).toBeVisible();
  await expect(videoTile.locator("video")).toBeVisible();

  assertNoBrowserIssues();
});

test("mobile project links open a single inline story and allow switching", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/#project-help-agent");
  const section = page.locator("#projects");
  const story = section.getByRole("region", { name: "Help Agent details" });
  await expect(story).toBeInViewport();
  await section.getByRole("combobox", { name: "Jump to project" }).selectOption("crystal-clash");
  await expect(story).toHaveCount(0);
  await expect(section.getByRole("region", { name: "Crystal Clash details" })).toBeInViewport();
  await expect(section.locator('[aria-expanded="true"]')).toHaveCount(1);
  await section.getByRole("button", { name: "Close Crystal Clash details" }).click();
  await expect(section.getByRole("button", { name: "Open details for Crystal Clash" })).toBeFocused();
});

test("Crystal Clash requires a continuous second of mouse hover", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/#projects");
  const card = page.getByRole("article", { name: "Crystal Clash", exact: true });
  const video = card.locator("video");
  await card.scrollIntoViewIfNeeded();
  await page.mouse.move(1, 1);
  await page.clock.install({ time: new Date("2026-01-01T10:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T10:00:10Z"));
  await card.hover();
  await page.clock.fastForward(999);
  await expect(video).toHaveCount(0);
  await page.mouse.move(1, 1);
  await page.clock.fastForward(1000);
  await expect(video).toHaveCount(0);
  await card.hover();
  await page.clock.fastForward(1000);
  await expect(video).toHaveAttribute("autoplay", "");
  await expect(video).toHaveJSProperty("muted", true);
  await page.clock.resume();
  await page.keyboard.press("Escape");
  await expect(video).toHaveCount(0);
});

test("one card grows in its row and the grid closes back to its original order", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#projects");
  const section = page.locator("#projects");
  await routeGalleryRequests(page);
  const compact = section.getByRole("article", { name: "ScummBench", exact: true });
  const right = section.getByRole("article", { name: "Crystal Clash", exact: true });
  const open = right.getByRole("button", { name: "Open details for Crystal Clash" });
  await expect(right.locator("video")).toHaveCount(0);
  await open.click();
  const player = right.locator("video");
  await expect(player).toHaveJSProperty("muted", true);
  await expect(player).toHaveAttribute("src", /\/showcase\/crystal-clash\.mp4/);
  await expect(right.getByRole("region", { name: "Crystal Clash details" })).toBeFocused();
  const box = await right.boundingBox();
  const neighbor = await compact.boundingBox();
  expect(box!.width).toBeGreaterThan(neighbor!.width * 2);
  expect(box!.x).toBeGreaterThan(neighbor!.x);
  expect(Math.abs(box!.y - neighbor!.y)).toBeLessThan(2);
  expect(box!.height).toBeGreaterThan(neighbor!.height * 2);
  await expect(right.getByText("Pre-Agentic Age", { exact: true })).toBeVisible();
  for (const name of ["Platforms", "Technologies"]) {
    await expect(right.getByRole("list", { name }).getByRole("listitem")).toHaveCount(2);
  }
  const links = right.getByRole("navigation", { name: "Crystal Clash links" });
  await expect(links.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", /tynker.com/);
  await expect(links.getByRole("link", { name: "Gallery" })).toHaveAttribute("href", /photos.app.goo.gl/);
  const next = right.getByRole("button", { name: "Next media for Crystal Clash" });
  await next.click();
  await expect(player).toHaveCount(0);
  await expect(right.getByRole("img", { name: "Crystal Clash media 1", exact: true })).toHaveAttribute("src", /001-crystal-clash.webp/);
  await next.press("ArrowLeft");
  await expect(player).toHaveAttribute("src", /crystal-clash.mp4/);
  await expect(player).toHaveJSProperty("muted", true);

  const repo = page.locator("#opensource").getByRole("article", { name: "agentbridge", exact: true });
  const trigger = repo.getByRole("button", { name: "Open details for agentbridge" });
  await trigger.click();
  await expect(open).toBeVisible();
  await expect(player).toHaveCount(0);
  await expect(repo.getByRole("region", { name: "agentbridge details" })).toBeFocused();
  await expect(repo.getByRole("button", { name: "Play agentbridge demo" })).toBeVisible();
  await expect(repo.getByRole("link", { name: "Open agentbridge on GitHub" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  expect((await right.boundingBox())!.width).toBeCloseTo(neighbor!.width, 0);
});

test("a cold OSS fragment mounts the portfolio and lands on the repository library", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#opensource");
  const section = page.locator("#opensource");
  await expect(section).toBeInViewport();
  await expect(section.getByRole("combobox", { name: "Sort open source repositories" })).toBeVisible();
  await expect.poll(() => section.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(3);
  await expect(page.locator("#projects").getByRole("status")).toContainText(`${projectsById.size} projects`);
  const repo = section.getByRole("article", { name: "agentbridge", exact: true });
  await expect(repo.getByRole("link", { name: "Open agentbridge on GitHub" })).toHaveAttribute("href", "https://github.com/tsilva/agentbridge");
});

test("mobile navigation reaches education from a fresh homepage", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await routeHostedTelemetry(page);
  const assertNoBrowserIssues = trackBrowserIssues(page);

  await page.goto("http://127.0.0.1:4173/");
  const mobileNav = page.locator("nav").filter({ has: page.getByRole("link", { name: "EDU", exact: true }) }).last();
  await expect(mobileNav).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const hero = page.locator("#hero");
  const profiles = hero.getByRole("navigation", { name: "Social profiles" });
  await expect(profiles).toHaveCSS("flex-direction", "row");
  await expect(profiles).toBeInViewport({ ratio: 1 });
  expect(await profiles.evaluate((el) => el.getBoundingClientRect().bottom))
    .toBeLessThan(await hero.getByRole("img", { name: "Tiago Silva" }).evaluate((el) => el.getBoundingClientRect().top));
  const contact = page.getByRole("link", { name: /let's talk on linkedin/i });
  const work = page.getByRole("link", { name: /see what I've built/i });
  const navTop = await mobileNav.evaluate((nav) => nav.getBoundingClientRect().top);
  const pause = hero.getByRole("button", { name: "Pause HUD animations" });
  for (const action of showHiringCTA ? [contact, work, pause] : [work, pause]) {
    await expect(action).toBeVisible();
    expect(await action.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThan(navTop);
  }

  await mobileNav.getByRole("link", { name: "EDU", exact: true }).click();
  await expect(page).toHaveURL(/#education$/);
  await expect.poll(async () => {
    const box = await page.locator("#education").boundingBox();
    return box ? Math.abs(box.y) : Infinity;
  }).toBeLessThan(3);
  await expect(mobileNav.getByRole("link", { name: "EDU", exact: true })).toHaveAttribute("aria-current", "page");

  await mobileNav.getByRole("link", { name: "PROJ", exact: true }).click();
  await expect.poll(async () => {
    const box = await page.locator("#projects").boundingBox();
    return box ? Math.abs(box.y) : Infinity;
  }).toBeLessThan(3);

  assertNoBrowserIssues();
  await context.close();
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`image viewer keeps keyboard focus and Escape returns to gallery (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await routeHostedTelemetry(page);
    await routeGalleryRequests(page);
    await page.goto("/#projects");
    const trigger = page.getByRole("button", { name: /open gallery with/i });
    await trigger.click();
    const gallery = page.getByRole("dialog", { name: "All Project Galleries", exact: true });
    const tile = gallery.getByRole("button", { name: "Open gallery item 1 from Block IDE - Arcade Maker", exact: true });
    await expect(tile.locator("img")).toBeVisible();
    expect(await gallery.locator("img[src]").count()).toBeLessThan(100);
    await tile.focus();
    await tile.press("Enter");
    const viewer = page.locator(".pswp");
    await expect(viewer).toBeVisible();
    await expect.poll(() => viewer.evaluate(el => el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Tab");
    await expect.poll(() => viewer.evaluate(el => el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Shift+Tab");
    await expect.poll(() => viewer.evaluate(el => el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(viewer).toHaveCount(0);
    await expect(gallery).toBeVisible();
    await expect(tile).toBeFocused();
    expect(await page.locator("body").evaluate(el => el.style.overflow)).toBe("hidden");
    await page.keyboard.press("Escape");
    await expect(gallery).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await page.locator("body").evaluate(el => el.style.overflow)).toBe("");
  });
}

test("technology search trims spaces and filter controls expose state and matching totals", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.goto("/#projects");
  const projects = page.locator("#projects");
  const pythonProjects = Array.from(projectsById.values()).filter(p => p.technologies.includes("Python")).length;
  await projects.getByRole("button", { name: /browse all/i }).click();
  const techBrowser = page.getByRole("dialog", { name: /tech_browser\.exe/i });
  await techBrowser.getByRole("textbox", { name: "Search technologies", exact: true }).fill(" Python ");
  const python = techBrowser.getByRole("button", { name: /^Python/ });
  await python.click();
  await expect(python).toHaveAttribute("aria-pressed", "true");
  await expect(techBrowser.getByText(/No technologies found/)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(projects.getByRole("status")).toContainText(
    new RegExp(`${pythonProjects} matching projects\\s*\\(${projectsById.size} total\\)`)
  );
  await projects.getByRole("button", { name: "Remove Python filter", exact: true }).click();
  await expect(projects.getByRole("button", { name: "ALL", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(projects.getByRole("status")).toContainText(`${projectsById.size} projects`);

  const openSource = page.locator("#opensource");
  // The GitHub snapshot changes independently of the homepage.
  const repos = githubRepos.filter((repo) => !/^(template|sandbox)-/.test(repo.name));
  const pythonCount = repos.filter((repo) => repo.language === "Python").length;
  const pythonFilter = openSource.getByRole("button", { name: `Python [${pythonCount}]`, exact: true });
  await expect(openSource.getByRole("status")).toContainText(`of ${repos.length} repositories`);
  await pythonFilter.click();
  await expect(pythonFilter).toHaveAttribute("aria-pressed", "true");
  await expect(openSource.getByRole("status")).toContainText(
    new RegExp(`of ${pythonCount} matching repositories\\s*\\(${repos.length} total\\)`)
  );
});

test("section navigation stays clear of the project filter controls", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.setViewportSize({ width: 1274, height: 720 });
  await page.goto("/");
  await page.getByRole("link", { name: "PROJ", exact: true }).click();
  await expect(page.locator("nav").first()).toBeHidden();
  await expect(page.locator("#projects").getByRole("button", { name: /browse all/i })).toBeInViewport();

  await page.setViewportSize({ width: 1920, height: 1080 });
  const sideNav = page.locator("nav").first();
  await expect(sideNav).toBeVisible();
  const navBox = await sideNav.boundingBox();
  const filterBox = await page.locator("#projects").getByRole("button", { name: /browse all/i }).boundingBox();
  expect(navBox).not.toBeNull();
  expect(filterBox).not.toBeNull();
  expect(navBox!.x).toBeGreaterThan(filterBox!.x + filterBox!.width);
});
