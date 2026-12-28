import { expect, test } from "@playwright/test";
import { isTsilvaEuUrl } from "../../web/src/lib/url-utils";

test("tsilva.eu URL helper matches only same-domain HTTP(S) URLs", () => {
  expect(isTsilvaEuUrl("https://tsilva.eu")).toBe(true);
  expect(isTsilvaEuUrl("https://www.tsilva.eu")).toBe(true);
  expect(isTsilvaEuUrl("https://foo.tsilva.eu")).toBe(true);

  expect(isTsilvaEuUrl("https://example.com")).toBe(false);
  expect(isTsilvaEuUrl("mailto:tiago@tsilva.eu")).toBe(false);
  expect(isTsilvaEuUrl("ftp://foo.tsilva.eu")).toBe(false);
  expect(isTsilvaEuUrl("not a url")).toBe(false);
  expect(isTsilvaEuUrl(undefined)).toBe(false);
});

test("sitemap stays host-scoped to the canonical site origin", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);

  const xml = await response.text();

  expect(xml).toContain("<loc>https://www.tsilva.eu/</loc>");
  expect(xml).not.toContain("aipit.tsilva.eu");
  expect(xml).not.toContain("dedrive.tsilva.eu");
});

test("homepage HTML exposes related tsilva.eu sites in server-rendered output", async ({ request }) => {
  const response = await request.get("/");
  expect(response.ok()).toBe(true);

  const html = await response.text();

  expect(html).toContain("RELATED_SITES");
  expect(html).toContain('href="https://aipit.tsilva.eu"');
  expect(html).toContain('href="https://dedrive.tsilva.eu"');
});

test("robots.txt points to the same canonical sitemap origin", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.ok()).toBe(true);

  const robots = await response.text();

  expect(robots).toContain("Sitemap: https://www.tsilva.eu/sitemap.xml");
  expect(robots).not.toContain("curriculum-vitae-r2.tsilva.eu");
});

test("shared projects and repositories have independent HTML, previews and canonical URLs", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const [path, title] of [["/projects/help-agent/", "Help Agent"], ["/oss/gradlab/", "GradLab"]]) {
    const response = await request.get(path);
    expect(response.ok()).toBe(true);
    const html = await response.text();
    expect(html).toContain(`<title>${title} | Tiago Silva</title>`);
    expect(html).toContain(`rel="canonical" href="https://www.tsilva.eu${path}"`);
    expect(html).toContain("<video");
    expect(sitemap).toContain(`<loc>https://www.tsilva.eu${path}</loc>`);
  }
});

test("employer links remain available and the résumé PDF stays unlisted", async ({ request }) => {
  const html = await (await request.get("/")).text();
  expect(html).toContain('href="/projects/help-agent/"');
  expect(html).toContain('href="/projects/byjus-coding-cup/"');
  expect(html).toContain("details/recommendations/");
  expect(html).not.toContain('href="/Tiago-Silva-Resume.pdf"');
  expect(await (await request.get("/llms.txt")).text()).not.toContain("/Tiago-Silva-Resume.pdf");
  const response = await request.get("/Tiago-Silva-Resume.pdf");
  expect(response.ok()).toBe(true);
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
});
