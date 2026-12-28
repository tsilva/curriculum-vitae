import { expect, test, type Page } from "@playwright/test";
import githubRepos from "../../web/src/data/github-data.json";
import oss from "../../data/oss-showcase.json";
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
  await expect(hero.getByText(/^REC /)).toBeVisible();
  await expect(hero.getByRole("button", { name: "My Story" })).toBeVisible();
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

for (const viewport of [{ width: 1440, height: 810 }, { width: 390, height: 844 }]) {
  test(`My story chapters, focus and employer navigation at ${viewport.width}px`, async ({ page }) => {
    await routeHostedTelemetry(page);
    await page.setViewportSize(viewport);
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "My Story" });
    const dialog = page.getByRole("dialog", { name: "ORIGIN_STORY.exe" });
    await trigger.press("Enter");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close my story" })).toBeFocused();
    await expect(dialog.getByRole("heading", { level: 3 })).toHaveCount(7);
    const prologue = dialog.getByRole("region", { name: "00 PROLOGUE" });
    await expect(prologue.locator("p")).toHaveText("👋 I'm a Software Engineer with 20+ years of experience and 60+ projects shipped.");
    await expect(prologue.locator("strong")).toHaveText("Software Engineer with 20+ years of experience and 60+ projects shipped");
    await expect(dialog.getByRole("region", { name: "01 FIRST_CONTACT" }).locator("p")).toHaveText(/^My earliest memories/);
    const gaps = await dialog.locator("section").evaluateAll(sections =>
      sections.slice(1).map((section, i) =>
        section.querySelector("h3")!.getBoundingClientRect().top -
        sections[i].querySelector("p:last-child")!.getBoundingClientRect().bottom
      )
    );
    expect(gaps.at(-1)).toBeCloseTo(gaps[0], 0);
    await expect(dialog.getByText("0x00057A34 = 03 -> FF")).toBeVisible();
    await expect(dialog.getByRole("link", { name: /neural network library/ })).toHaveAttribute("href", "/projects/neuralj/");
    await expect(dialog.getByRole("link", { name: /my first neural network/i })).toHaveAttribute(
      "href", "https://github.com/tsilva/college-cerebro"
    );
    await expect(dialog.getByRole("link", { name: "AI tools and applications" })).toHaveAttribute(
      "href", "https://github.com/tsilva?tab=repositories"
    );
    const chapters = dialog.getByRole("navigation").getByRole("button");
    for (const index of [5, 6, 1, 0]) {
      await chapters.nth(index).click();
      await expect(dialog.getByRole("heading", { level: 3 }).nth(index)).toBeInViewport();
      await expect(chapters.nth(index)).toHaveAttribute("aria-current", "step");
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await dialog.getByRole("button", { name: "Go to chapter 3: GOING PRO" }).click();
    await dialog.getByRole("link", { name: "Tynker", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator("#employer-tynker")).toBeInViewport();
  });
}

const projectsById = new Map([...cv.projects_db, ...showcase.webProjects].map(project => [project.id, project]));

test("the project library shows the full curated grid without a toolbar", async ({ page }) => {
  await routeHostedTelemetry(page);
  await routeGalleryRequests(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: /see what I've built/i }).click();
  const section = page.locator("#projects");
  const cards = section.getByRole("button", { name: /^Open details for / });
  const feature = section.getByRole("region", { name: "Featured projects" });
  await expect(feature.getByRole("heading", { name: "Crystal Clash" })).toBeVisible();
  await expect(cards).toHaveCount(projectsById.size);
  for (const [i, id] of showcase.libraryOrder.entries()) {
    await expect(cards.nth(i)).toHaveAccessibleName(`Open details for ${projectsById.get(id)!.title}`);
  }
  await section.getByRole("button", { name: "Previous project" }).click();
  await expect(section.locator("[data-feature]")).toHaveAttribute("data-feature", showcase.libraryOrder.at(-1)!);
  await section.getByRole("button", { name: "Next project" }).click();
  await expect(feature.getByRole("heading", { name: "Crystal Clash" })).toBeVisible();
  await expect(feature.getByRole("button")).toHaveCount(1);
  await expect(feature.getByRole("button")).toHaveAccessibleName("View project");
  await section.getByRole("button", { name: "Play project slideshow" }).click();
  await expect(feature.locator("video")).toHaveJSProperty("muted", true);
  await section.getByRole("button", { name: "Pause project slideshow" }).click();
  await expect(feature.locator("video")).toHaveJSProperty("paused", true);
  await expect(section.getByRole("button", { name: /^View all .* projects$/ })).toHaveCount(0);
  await expect(cards).toHaveCount(projectsById.size);
  await expect(section.getByRole("group", { name: "Project categories" })).toHaveCount(0);
  await expect(section.getByRole("button", { name: "Search and filter projects" })).toHaveCount(0);
  await expect(section.getByRole("searchbox")).toHaveCount(0);
  await expect(section.getByRole("combobox")).toHaveCount(0);
});

test("company links filter the slideshow, grid and reader in library order", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.goto("/#experience");
  const section = page.locator("#projects");
  const cards = section.locator("[data-card]");
  for (const id of ["tynker", "ripe-productions"]) {
    const company = cv.employers.find(employer => employer.id === id)!;
    const membership = new Set<string>(company.projectIds);
    const ids = showcase.libraryOrder.filter(project => membership.has(project));
    await page.locator(`#employer-${id}`).getByRole("link", { name: /^All \d+ projects/ }).click();
    await expect(page).toHaveURL(new RegExp(`#projects/${id}$`));
    await expect(section.getByRole("heading", { name: /^projects$/i })).toBeInViewport();
    await expect(cards).toHaveCount(company.projectIds.length);
    expect(await cards.evaluateAll(items => items.map(item => item.getAttribute("data-card")))).toEqual(ids);
    await expect(section.getByRole("region", { name: "Featured projects" })).toContainText(company.name);
    await section.getByRole("button", { name: "View project" }).click();
    await expect(section.getByRole("group", { name: "Project navigation" })).toContainText(`/ ${ids.length}`);
    await section.getByRole("button", { name: "Grid", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#projects/${id}$`));
    await expect(cards).toHaveCount(ids.length);
  }
  await section.getByRole("link", { name: /clear .* filter/i }).click();
  await expect(cards).toHaveCount(projectsById.size);
});

test("experience cards open the selected project inside the employer filter", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#experience");
  const section = page.locator("#projects");
  const heading = section.getByRole("heading", { name: /^projects$/i });
  const selected = section.locator("[data-card][aria-expanded=true]");
  const cards = section.locator("[data-card]");
  const help = page.locator("#employer-tynker").getByRole("article", { name: "Help Agent" });
  await help.click({ position: { x: 15, y: 15 } });
  await expect(page).toHaveURL(/#projects\/tynker\/help-agent$/);
  await expect(heading).toBeInViewport();
  await expect(selected).toHaveAttribute("data-card", "help-agent");
  await expect(cards).toHaveCount(14);
  await expect(section.locator("[data-details]")).toBeFocused();
  await section.getByRole("link", { name: /Back to Tynker/ }).click();
  await expect(page).toHaveURL(/#employer-tynker$/);
  await expect(page.locator("#employer-tynker").getByRole("heading")).toBeInViewport();

  await page.locator("#employer-ripe-productions").getByRole("link", { name: "Karl Kustomize" }).click();
  await expect(selected).toHaveAttribute("data-card", "karl-kustomize");
  // The warm reader should open without cutting the native scroll short.
  await expect.poll(() => section.evaluate(async element => {
    const before = element.getBoundingClientRect().top;
    await new Promise(requestAnimationFrame);
    const after = element.getBoundingClientRect().top;
    return after > 2 && after < before;
  }), { intervals: [25, 50] }).toBe(true);
  await expect(heading).toBeInViewport();
  await expect(cards).toHaveCount(3);
  await section.getByRole("button", { name: "Next project" }).click();
  await expect(page).toHaveURL(/#projects\/ripe-productions\/myswear-online-store$/);
  await page.reload();
  await expect(selected).toHaveAttribute("data-card", "myswear-online-store");
  await expect(heading).toBeInViewport();
  await section.getByRole("button", { name: "Grid", exact: true }).click();
  await expect(page).toHaveURL(/#projects\/ripe-productions$/);
  await expect(section.getByRole("link", { name: /Clear RIPE Productions filter/ })).toBeVisible();
  await expect(cards).toHaveCount(3);
  await section.getByRole("link", { name: /Back to RIPE Productions/ }).click();
  await expect(page.locator("#employer-ripe-productions").getByRole("heading")).toBeInViewport();
});

test("a short experience caption uses only one line of vertical space", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.goto("/#experience");
  const employer = page.locator("#employer-ripe-productions");
  await employer.getByRole("link", { name: "Karl Kustomize" }).hover();
  const caption = employer.getByText(showcase.overrides["karl-kustomize"].card.summary);
  await expect(caption).toBeVisible();
  const lines = await caption.evaluate(element =>
    element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight)
  );
  expect(lines).toBeCloseTo(1, 1);
});

test("experience previews load on interaction and respect reduced motion", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.goto("/#experience");
  const employer = page.locator("#employer-tynker");
  const preview = employer.locator("article").filter({
    has: page.getByRole("link", { name: "Help Agent", exact: true }),
  });
  const link = preview.getByRole("link");
  const video = preview.locator("video");
  await expect(employer.locator("video[src]")).toHaveCount(0);
  await link.hover();
  await expect(video).toHaveAttribute("src", /showcase\/help-agent\.mp4/);
  await expect(video).toHaveJSProperty("muted", true);
  await expect(video).toHaveCSS("opacity", "1");
  await expect(employer.getByText(showcase.overrides["help-agent"].card.summary)).toBeVisible();
  await employer.getByRole("heading").hover();
  await expect(video).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await link.hover();
  await expect(video).toHaveCount(0);
  await preview.getByRole("button", { name: /play animation/i }).click();
  await expect(video).toHaveCSS("opacity", "1");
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
  await expect(page.getByRole("heading", { name: "EXPERIENCE_LOG" })).toBeVisible();
  await expect(page.locator("#backstory, #career-heading")).toHaveCount(0);
  const contact = hero.getByRole("link", { name: /let's talk/i });
  const work = hero.getByRole("link", { name: /see what I've built/i });
  if (showHiringCTA) {
    await expect(contact).toHaveAttribute("href", "https://www.linkedin.com/in/engtiagosilva/");
  } else {
    await expect(contact).toHaveCount(0);
    await expect(work).toHaveCSS("font-weight", "600");
  }
  await expect(hero.getByText("Portugal", { exact: true })).toBeVisible();
  await expect(hero.getByText("Open to remote US roles")).toHaveCount(showHiringCTA ? 1 : 0);
  await expect(work).toHaveAttribute("href", "#projects");
  await expect(page.getByRole("link", { name: /^(Résumé|Contact me)$/i })).toHaveCount(0);
  await expect(page.locator("#projects")).toHaveAttribute("aria-busy", "true");
  await expect(page.locator('#projects img[src*="/showcase/"], #projects img[src*="/project-cards/"]')).toHaveCount(0);
  await expect(page.locator("#experience video[src]")).toHaveCount(0);
  await work.click();
  await expect(page.locator("section#projects")).toBeInViewport();

  const projectCard = page.getByRole("button", { name: /open details for help agent/i });
  const story = page.getByRole("region", { name: "Help Agent details" });
  await expect(story).toHaveCount(0);
  await expect(projectCard).toHaveAttribute("aria-expanded", "false");
  await projectCard.press("Enter");
  await expect(story).toBeFocused();
  await expect(page).toHaveURL(/#project-help-agent$/);
  await expect(story.getByRole("link", { name: /permalink/i })).toHaveAttribute("href", "/projects/help-agent/");
  await expect(story.getByText(/I built the retrieval pipeline/)).toBeVisible();
  await expect(story.getByRole("link", { name: /Help Agent in Parents page/ })).toHaveAttribute("href", "https://www.tynker.com/parents/");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await story.getByRole("button", { name: "Next media for Help Agent" }).click();
  await expect(story.getByText(/^02 \//)).toBeVisible();
  await story.getByRole("button", { name: "Previous media for Help Agent" }).click();
  await expect(story.locator("video")).toBeVisible();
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
  await section.getByRole("button", { name: "Previous project" }).click();
  await expect(section.getByRole("region", { name: /MYSWEAR.*details/i })).toBeVisible();
  await section.getByRole("button", { name: "Previous project" }).click();
  await expect(section.getByRole("region", { name: "ScummBench details" })).toBeVisible();
  await section.getByRole("button", { name: "Previous project" }).click();
  await expect(story).toHaveCount(0);
  await expect(section.getByRole("region", { name: "Crystal Clash details" })).toBeInViewport();
  await expect(section.locator("[data-details]")).toHaveCount(1);
  await section.getByRole("button", { name: "Close Crystal Clash details" }).click();
  const card = section.getByRole("button", { name: "Open details for Crystal Clash" });
  await expect(card).toBeFocused();
  await expect(card).toHaveAttribute("data-viewed", "true");
  await expect(card.getByText("Programmable bot battles")).toBeVisible();
  await expect(section.locator("[data-feature]")).toHaveAttribute("data-feature", "crystal-clash");
});

test("hover previews the demo without moving focus or opening the reader", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#projects");
  const section = page.locator("#projects");
  const card = section.getByRole("button", { name: "Open details for Help Agent" });
  await section.getByRole("button", { name: "View project", exact: true }).focus();
  await card.hover();
  await expect(card.locator("video")).toHaveJSProperty("muted", true);
  await expect(card.locator("video")).toHaveCSS("opacity", "1");
  await expect(card.locator("video")).toHaveAttribute("src", /help-agent\.mp4/);
  await page.waitForTimeout(1100);
  await expect(section.locator("[data-details]")).toHaveCount(0);
  await expect(section.getByRole("button", { name: "View project", exact: true })).toBeFocused();
  await page.mouse.move(1, 1);
  await expect(card.locator("video")).toHaveCount(0);
  await page.route("**/showcase/scummbench.mp4*", route => route.abort());
  const second = section.getByRole("button", { name: "Open details for ScummBench" });
  await second.hover();
  await expect(second.locator('img[src*="preview-scummbench.webp"]')).toBeVisible();
});

test("featured videos play once in view and respect pause, section changes and reduced motion", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#projects");
  const projects = page.locator("#projects");
  const video = projects.locator("[data-feature] video");
  const oss = page.locator("#opensource [data-feature] video");
  await expect(video).toHaveJSProperty("muted", true);
  await expect(video).toHaveJSProperty("playsInline", true);
  await expect(video).toHaveJSProperty("loop", false);
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);
  await expect(oss).toHaveCount(0);
  await projects.getByRole("button", { name: "Pause project slideshow" }).click();
  await expect(video).toHaveJSProperty("paused", true);
  await projects.getByRole("button", { name: "Next project" }).click();
  await expect(video).toHaveAttribute("src", /scummbench\.mp4/);
  await expect(video).toHaveJSProperty("paused", true);
  await projects.getByRole("button", { name: "Play project slideshow" }).click();
  await expect(video).toHaveJSProperty("paused", false);
  await projects.getByRole("button", { name: "Previous project" }).click();
  await expect(video).toHaveJSProperty("paused", false);
  await page.locator("#opensource [data-feature]").scrollIntoViewIfNeeded();
  await expect(oss).toHaveJSProperty("muted", true);
  await expect(oss).toHaveJSProperty("paused", false);
  await expect(video).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(oss).toHaveCount(0);
  await expect(page.locator("#opensource").getByRole("button", { name: "Play repository slideshow" })).toBeVisible();
});

test("the banner holds the last frame until the next clip can play", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let release!: () => void;
  const waiting = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/showcase/scummbench.mp4*", async route => {
    await waiting;
    await route.continue();
  });
  await page.goto("/#projects");
  const feature = page.locator("#projects [data-feature]");
  const active = feature.locator("video[aria-label]");
  const previous = feature.locator("video[aria-hidden=true]");
  await expect(active).toHaveJSProperty("paused", false);
  try {
    await active.dispatchEvent("ended");
    await expect(feature).toHaveAttribute("data-feature", "scummbench");
    await expect(previous).toHaveAttribute("data-clip", "crystal-clash");
    await expect(previous).toHaveJSProperty("paused", true);
    await expect(previous).toHaveCSS("opacity", "1");
  } finally {
    release();
  }
  await expect(active).toHaveJSProperty("paused", false);
  await expect(previous).toHaveCount(0);
  await expect(active).toHaveAttribute("data-clip", "scummbench");
});

test("OSS autoplay advances to the next repository when the clip finishes", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#opensource");
  const section = page.locator("#opensource");
  const feature = section.locator("[data-feature]");
  await expect(feature).toHaveAttribute("data-feature", "gradlab");
  await expect(feature.locator("video[aria-label]")).toHaveJSProperty("loop", false);
  await expect(feature).toHaveAttribute("data-feature", "agentdesk", { timeout: 18_000 });
  await expect(section.locator("[data-playing]")).toHaveAttribute("data-card", "agentdesk");
  await expect(section.locator("[data-viewed]")).toHaveCount(0);
  await expect(feature.locator("video[aria-label]")).toHaveJSProperty("paused", false);
  await expect(page).toHaveURL(/#opensource$/);
});

test("project autoplay advances through the curated demos and pauses on the current project", async ({ page }) => {
  await routeHostedTelemetry(page);
  await routeGalleryRequests(page);
  await page.goto("/#projects");
  const section = page.locator("#projects");
  const cards = section.locator("[data-card]");
  await expect(cards).toHaveCount(projectsById.size);
  const total = await cards.count();
  expect(total).toBeGreaterThan(1);
  const second = await cards.nth(1).getAttribute("data-card");
  await section.locator("[data-feature]").scrollIntoViewIfNeeded();
  const video = section.locator("[data-feature] video[aria-label]");
  await expect(video).toHaveJSProperty("loop", false);
  await expect(video).toHaveJSProperty("paused", false);
  // Let the first demo finish naturally. Playback stays in the banner.
  await expect(section.locator("[data-feature]")).toHaveAttribute("data-feature", second!, { timeout: 18_000 });
  await expect(section.getByRole("group", { name: "Project navigation" })).toContainText(`02 / ${String(total).padStart(2, "0")}`);
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);
  await section.getByRole("button", { name: "Pause project slideshow" }).click();
  await expect(video).toHaveJSProperty("paused", true);
  await expect(section.locator("[data-playing]")).toHaveCount(0);
  await expect(section.locator("[data-feature]")).toHaveAttribute("data-feature", second!);
  await expect(page).toHaveURL(/#projects$/);
  await expect(section.locator("[data-details]")).toHaveCount(0);
  await expect(cards).toHaveCount(total);
});

test("the banner wraps after the last project", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#projects");
  const section = page.locator("#projects");
  const feature = section.locator("[data-feature]");
  const video = feature.locator("video[aria-label]");
  await section.getByRole("button", { name: "Previous project" }).click();
  await expect(feature).toHaveAttribute("data-feature", showcase.libraryOrder.at(-1)!);
  await expect(video).toHaveJSProperty("paused", false);
  await video.dispatchEvent("ended");
  await expect(feature).toHaveAttribute("data-feature", showcase.libraryOrder[0]);
  await expect(video).toHaveJSProperty("paused", false);
});

test("desktop reader keeps the library alongside the story and returns to the grid", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#projects");
  const section = page.locator("#projects");
  await routeGalleryRequests(page);
  const compact = section.getByRole("button", { name: "Open details for ScummBench" });
  const open = section.getByRole("button", { name: "View project" });
  const initial = await open.boundingBox();
  await open.hover();
  await expect(open.locator("video")).toHaveCount(0);
  await open.click();
  const right = section.getByRole("region", { name: "Crystal Clash details" });
  const player = right.locator("video");
  await expect(player).toHaveJSProperty("muted", true);
  await expect(player).toHaveAttribute("src", /\/showcase\/crystal-clash\.mp4/);
  await expect(right).toBeFocused();
  const box = await right.boundingBox();
  const neighbor = await compact.boundingBox();
  expect(box!.width).toBeGreaterThan(neighbor!.width * 2);
  expect(box!.x).toBeGreaterThan(neighbor!.x);
  await expect(section.getByRole("button", { name: "Open details for Crystal Clash" })).toHaveAttribute("aria-expanded", "true");
  await expect(right.locator("time")).toHaveText("2018");
  await expect(section.getByText(/(?:pre|post)-agentic age/i)).toHaveCount(0);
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
  const details = page.locator("#opensource").getByRole("region", { name: "agentbridge details" });
  await expect(details).toBeFocused();
  await expect(details.locator("video")).toHaveAttribute("src", /agentbridge\.mp4/);
  await expect(details.getByRole("link", { name: "Open agentbridge on GitHub" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  expect((await open.boundingBox())!.width).toBeCloseTo(initial!.width, 0);
});

const repositoryCount = new Set([
  ...githubRepos.filter(repo => !/^(template|sandbox)-/.test(repo.name)).map(repo => repo.name),
  ...oss.featured.filter(f => f.forkHomepage && f.start).map(f => f.repo),
]).size;

test("a cold OSS fragment mounts the portfolio and lands on the repository library", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#opensource");
  const section = page.locator("#opensource");
  await expect(section).toBeInViewport();
  await expect(section.getByRole("region", { name: "Featured repositories" })).toBeVisible();
  await expect(section.getByRole("article")).toHaveCount(repositoryCount);
  await expect.poll(() => section.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(3);
  await expect(page.locator("#projects").getByRole("status")).toContainText(`${projectsById.size} projects`);
  const repo = section.getByRole("article", { name: "agentbridge", exact: true });
  await expect(repo.getByRole("link", { name: "Open agentbridge on GitHub" })).toHaveAttribute("href", "https://github.com/tsilva/agentbridge");
});

test("OSS cards and reader keep the slideshow order and remember only opened entries", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#opensource");
  const section = page.locator("#opensource");
  const cards = section.locator("[data-card]");
  const second = cards.nth(1);
  await expect(second).toHaveAttribute("data-card", "agentdesk");
  await expect(second.getByText("AI coding dashboard")).toBeVisible();
  await second.click();
  await expect(section.getByRole("group", { name: "Repository navigation" })).toContainText(`2 / ${repositoryCount}`);
  await section.getByRole("button", { name: "Grid", exact: true }).click();
  await expect(second).toBeFocused();
  await expect(section.locator("[data-feature]")).toHaveAttribute("data-feature", "agentdesk");
  await expect(section.locator("[data-viewed]")).toHaveAttribute("data-card", "agentdesk");
  await page.reload();
  await expect(second).toHaveAttribute("data-viewed", "true");
  await section.getByRole("button", { name: "Open details for ViZDoom Turbo" }).click();
  const story = section.getByRole("region", { name: "ViZDoom Turbo details" });
  await expect(story.getByRole("link", { name: /on GitHub/ })).toHaveAttribute("href", "https://github.com/tsilva/env-ViZDoom-turbo");
  await expect(story.getByText("Stars")).toHaveCount(0);
});

test("the OSS tour and reader lead directly to the repository grid", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#opensource");
  const section = page.locator("#opensource");
  const banner = section.getByRole("region", { name: "Featured repositories" });
  const button = (name: string) => section.getByRole("button", { name, exact: true });
  await expect(banner.getByRole("heading", { name: "GradLab" })).toBeVisible();
  await expect(section.locator('[data-card="gradlab"]')).toHaveCount(1);
  await button("Next repository").click();
  await expect(banner.getByRole("heading", { name: "AgentDesk" })).toBeVisible();
  await button("Previous repository").click();
  await button("Play repository slideshow").click();
  await expect(banner.locator("video")).toHaveJSProperty("muted", true);
  await button("Pause repository slideshow").click();
  await button("View repository").click();
  await expect(page).toHaveURL(/#repo-gradlab$/);
  await expect(section.getByRole("region", { name: "gradlab details" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button("View repository")).toBeFocused();
  await expect(section.getByRole("button", { name: /^View all .* repositories$/ })).toHaveCount(0);
  await expect(section.getByRole("article")).toHaveCount(repositoryCount);
  await expect(section.getByRole("status")).toHaveText(`${repositoryCount} repositories`);
  await expect(section.getByRole("searchbox")).toHaveCount(0);
  await expect(section.getByRole("group", { name: "Repository languages" })).toHaveCount(0);
  await expect(button("Search and filter repositories")).toHaveCount(0);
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
    await page.goto("/#project-crystal-clash");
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

test("section navigation stays clear of the project slideshow controls", async ({ page }) => {
  await routeHostedTelemetry(page);
  await page.setViewportSize({ width: 1274, height: 720 });
  // At this width the bottom navigation appears once the hero scrolls away.
  await page.goto("/#experience");
  await page.getByRole("link", { name: "PROJ", exact: true }).click();
  await expect(page.locator("nav").first()).toBeHidden();
  await expect(page.locator("#projects").getByRole("group", { name: "Project navigation" })).toBeInViewport();

  await page.setViewportSize({ width: 1920, height: 1080 });
  const sideNav = page.locator("nav").first();
  await expect(sideNav).toBeVisible();
  const navBox = await sideNav.boundingBox();
  const pagerBox = await page.locator("#projects").getByRole("group", { name: "Project navigation" }).boundingBox();
  expect(navBox).not.toBeNull();
  expect(pagerBox).not.toBeNull();
  expect(navBox!.x).toBeGreaterThan(pagerBox!.x + pagerBox!.width);
});
