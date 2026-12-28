import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import settings from "../../data/oss-showcase.json";
import { featuredRepositories, orderRepositories, publicGithubRepos, relatedSites, repositoryCard, repositoryLibrary } from "../../web/src/lib/oss-showcase";

test("each registered repository print has its own still and hover clip", () => {
  const paths = new Set<string>();
  for (const name of settings.prints) {
    const card = repositoryCard(name);
    assert.ok(card);
    for (const path of [card.image, card.video]) {
      assert.match(path, /^\/showcase\/oss-[a-z0-9-]+\.(webp|mp4)$/);
      assert.ok(!paths.has(path), path);
      assert.ok(existsSync(new URL("../../web/public" + path, import.meta.url)), path);
      paths.add(path);
    }
  }
  assert.equal(repositoryCard("new-repository-without-artwork"), undefined);
});

const repo = (name: string, year: number, stars: number) => ({
  id: name, name, stars, updatedAt: year + "-01-01T00:00:00Z", language: "Python",
  description: "", createdAt: "2020-01-01T00:00:00Z", forks: 0, url: "https://github.com/tsilva/" + name,
});

test("curation skips missing pins and keeps new repositories in descending activity order", () => {
  const [first, , third] = settings.pinned;
  const source = [repo("new", 2026, 1), repo(third, 2024, 8), repo("other", 2025, 1), repo(first, 2023, 0)];
  const names = (order: "curated" | "recent" | "stars") => orderRepositories(source, order).map(r => r.name);
  assert.deepEqual(names("curated"), [first, third, "new", "other"]);
  assert.deepEqual(names("recent"), ["new", "other", third, first]);
  assert.deepEqual(names("stars"), [third, "new", "other", first]);
  assert.equal(source[0].name, "new");
});

test("visible pins lead the catalog and related sites use the same public demo links", () => {
  const names = publicGithubRepos.map(repo => repo.name);
  assert.equal(new Set(settings.pinned).size, settings.pinned.length);
  assert.equal(new Set(names).size, names.length);
  assert.ok(names.every(name => !/^(template|sandbox)-/.test(name)));
  const visiblePins = settings.pinned.filter(name => names.includes(name));
  assert.deepEqual(names.slice(0, visiblePins.length), visiblePins);
  for (const [name, url] of Object.entries(settings.homepageOverrides)) {
    if (!names.includes(name)) continue;
    assert.equal(publicGithubRepos.find(repo => repo.name === name)?.homepageUrl, url);
    const related = relatedSites.find(repo => repo.name === name);
    if (url === null) {
      assert.equal(related, undefined);
      const slide = featuredRepositories(publicGithubRepos).find(item => item.id === name);
      if (slide) assert.equal(slide.homepage, null);
    } else {
      assert.equal(related?.homepageUrl, url);
    }
  }
});

test("the banner can use a project's original year without changing repository metadata", () => {
  const project = repo("recovered", 2026, 0);
  const feature = { ...settings.featured[0], repo: project.name, start: "2005" };
  const [slide] = featuredRepositories([project], [feature]);
  assert.equal(slide.start, "2005");
  assert.equal(project.createdAt, "2020-01-01T00:00:00Z");
});

test("the banner follows feature order, skips missing repositories and uses public links", () => {
  const first = repo("one", 2024, 3);
  const second = { ...repo("two", 2025, 1), homepageUrl: "https://two.tsilva.eu/" };
  const features = ["two", "missing", "one"].map(name => ({ ...settings.featured[0], repo: name }));
  const slides = featuredRepositories([first, second], features);
  assert.deepEqual(slides.map(slide => slide.id), ["two", "one"]);
  assert.equal(slides[0].homepage, "https://two.tsilva.eu");
  assert.equal(slides[1].homepage, null);
  assert.equal(slides[1].source, first.url);
  assert.equal(slides[1].start, "2020");
  assert.deepEqual(featuredRepositories([first], []), []);
  assert.deepEqual(featuredRepositories([]), []);
});

test("a featured fork needs an explicit homepage and year and leaves the GitHub snapshot unchanged", () => {
  const fork = { ...settings.featured[0], repo: "example-fork", start: "2026", forkHomepage: "https://example.org/" };
  const catalog = [repo("one", 2024, 3)];
  const [slide] = featuredRepositories(catalog, [fork]);
  assert.equal(slide.source, "https://github.com/tsilva/example-fork");
  assert.equal(slide.homepage, "https://example.org");
  assert.equal(slide.start, "2026");
  assert.deepEqual(catalog.map(project => project.name), ["one"]);
  assert.deepEqual(featuredRepositories(catalog, [{ ...fork, start: undefined }]), []);
  assert.deepEqual(featuredRepositories(catalog, [{ ...fork, forkHomepage: undefined }]), []);
});

test("the shared OSS order includes each repository and featured fork once", () => {
  const entries = repositoryLibrary(publicGithubRepos);
  const featured = featuredRepositories(publicGithubRepos);
  const ids = entries.map(e => e.id);
  assert.deepEqual(ids.slice(0, featured.length), featured.map(s => s.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(new Set(ids), new Set([...publicGithubRepos, ...featured].map(r => r.id)));
  for (const entry of entries) {
    assert.ok(entry.caption.trim(), entry.id);
    if (!entry.repo) {
      assert.ok(entry.links.homepage);
      assert.equal(entry.links.source, "https://github.com/tsilva/" + entry.id);
    } else {
      assert.equal(entry.repo.id, entry.id);
    }
    if (entry.previewOnly) assert.equal(entry.media.video, entry.media.card?.video);
    if (!entry.media.video && entry.previewOnly) continue;
    for (const path of [entry.media.video, entry.media.image]) {
      assert.ok(path && existsSync(new URL("../../web/public" + path, import.meta.url)), entry.id);
    }
  }
  assert.deepEqual(repositoryLibrary([]), []);
});

test("a new repository without art retains its place and uses its description", () => {
  const fresh = { ...repo("fresh", 2026, 0), description: "Test new code" };
  const entry = repositoryLibrary([fresh]).find(item => item.id === fresh.id);
  assert.equal(entry?.caption, fresh.description);
  assert.equal(entry?.media.video, undefined);
});
