import { expect, test, type Page } from "@playwright/test";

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

test("desktop smoke flow covers modals, gallery, and R2 assets", async ({ page }) => {
  await routeHostedTelemetry(page);
  await routeGalleryRequests(page);
  const assertNoBrowserIssues = trackBrowserIssues(page);

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /tiago silva/i })).toBeVisible();
  await expect(page.getByText(/fullstack software engineer/i)).toBeVisible();

  await page.locator("#projects").scrollIntoViewIfNeeded();

  const projectCard = page.getByRole("button", { name: /open details for help agent/i });
  await expect(projectCard).toBeVisible();
  await projectCard.focus();
  await projectCard.press("Enter");

  const projectDialog = page.getByRole("dialog", { name: /accessing: help_agent\.dat/i });
  const galleryTrigger = projectDialog
    .getByRole("button", { name: /open help agent gallery/i })
    .first();
  await expect(projectDialog).toBeVisible();
  await expect(projectDialog.getByRole("button", { name: /close help agent details/i })).toBeFocused();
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
  await expect(
    projectDialog.getByRole("button", { name: /close help agent details/i })
  ).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(projectDialog).toBeHidden();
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

  await page.goto("/");

  await page.locator("#projects").scrollIntoViewIfNeeded();

  const projectCard = page.getByRole("button", { name: /open details for help agent/i });
  await expect(projectCard).toBeVisible();
  await projectCard.click();

  const projectDialog = page.getByRole("dialog", { name: /accessing: help_agent\.dat/i });
  await expect(projectDialog).toBeVisible();
  await projectDialog.getByRole("button", { name: /open help agent gallery/i }).click();

  const galleryDialog = page.getByRole("dialog", { name: /help agent/i });
  await expect(galleryDialog).toBeVisible();

  const videoTile = galleryDialog.locator("button").filter({ hasText: "VIDEO" }).first();
  await expect(videoTile).toBeVisible();
  await expect(videoTile.locator("video")).toBeVisible();

  assertNoBrowserIssues();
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
    await page.goto("/");
    const trigger = page.getByRole("button", { name: /open projects gallery with/i });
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
  await page.goto("/");
  const projects = page.locator("#projects");
  const python = projects.getByRole("button", { name: "Python [16]", exact: true });
  await python.click();
  await expect(python).toHaveAttribute("aria-pressed", "true");
  await expect(projects.getByRole("status")).toContainText(/Displaying \d+ of 16 matching projects\s*\(59 total\)/);
  await projects.getByRole("button", { name: /browse all/i }).click();
  const techBrowser = page.getByRole("dialog", { name: /tech_browser\.exe/i });
  await techBrowser.getByRole("textbox", { name: "Search technologies", exact: true }).fill(" Python ");
  await expect(techBrowser.getByRole("button", { name: /^Python/ })).toHaveAttribute("aria-pressed", "true");
  await expect(techBrowser.getByText(/No technologies found/)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await projects.getByRole("button", { name: "Remove Python filter", exact: true }).click();
  await expect(python).toHaveAttribute("aria-pressed", "false");
  await expect(projects.getByRole("button", { name: "ALL", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(projects.getByRole("status")).toContainText(/of 59 projects/);

  const openSource = page.locator("#opensource");
  await openSource.getByRole("button", { name: "Python [28]", exact: true }).click();
  await expect(openSource.getByRole("status")).toContainText(/of 28 matching repositories\s*\(50 total\)/);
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
