import assert from "node:assert/strict";
import test from "node:test";
import settings from "../../data/oss-showcase.json";
import { orderRepositories, publicGithubRepos, relatedSites } from "../../web/src/lib/oss-showcase";

const repo = (name: string, year: number, stars: number) => ({
  id: name, name, stars, updatedAt: year + "-01-01T00:00:00Z", language: "Python",
  description: "", createdAt: "2020-01-01T00:00:00Z", forks: 0, url: "https://github.com/tsilva/" + name,
});

test("curation skips missing pins and keeps new repositories in descending activity order", () => {
  const source = [repo("new", 2026, 1), repo("llame", 2024, 8), repo("other", 2025, 1), repo("aigrounds", 2023, 0)];
  const names = (order: "curated" | "recent" | "stars") => orderRepositories(source, order).map(r => r.name);
  assert.deepEqual(names("curated"), ["aigrounds", "llame", "new", "other"]);
  assert.deepEqual(names("recent"), ["new", "other", "llame", "aigrounds"]);
  assert.deepEqual(names("stars"), ["llame", "new", "other", "aigrounds"]);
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
    assert.equal(relatedSites.find(repo => repo.name === name)?.homepageUrl, url);
  }
});
