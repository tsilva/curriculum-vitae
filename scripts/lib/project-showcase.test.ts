import assert from "node:assert/strict";
import test from "node:test";
import { projectShowcase } from "../../web/src/lib/project-showcase";
import type { Project } from "../../web/src/types/cv";

function project(id: string, start: string): Project {
  return { id, title: id, start, emoji: "", tldr: "", client: "", narrative: "", technologies: [], links: [] };
}

const source = [project("new", "2024"), project("middle", "2020"), project("old", "2010")];
const config = {
  featured: ["middle", "old"],
  libraryOrder: ["old"],
  webProjects: [project("personal", "2026")],
  topics: { Games: ["new", "old"] },
};

test("slides and pins are independent, with every unpinned project still present once", () => {
  const { featured, curated, newest, topics } = projectShowcase(source, config);
  assert.deepEqual(featured.map(p => p.id), ["middle", "old"]);
  assert.deepEqual(curated.map(p => p.id), ["old", "personal", "new", "middle"]);
  assert.deepEqual(newest.map(p => p.id), ["personal", "new", "middle", "old"]);
  assert.deepEqual(curated.filter(p => topics[0].projects.has(p)).map(p => p.id), ["old", "new"]);
  assert.deepEqual(source.map(p => p.id), ["new", "middle", "old"]);
});

test("clearing either list does not remove projects or require a slide", () => {
  const result = projectShowcase(source, { ...config, featured: [], libraryOrder: [] });
  assert.deepEqual(result.featured, []);
  assert.deepEqual(result.curated, result.newest);
  assert.equal(projectShowcase(source, { ...config, featured: ["personal"] }).featured[0].id, "personal");
});

test("invalid IDs fail with the name of the list and offending project", () => {
  assert.throws(() => projectShowcase(source, { ...config, featured: ["typo"] }), /featured.*unknown.*typo/);
  assert.throws(() => projectShowcase(source, { ...config, libraryOrder: ["old", "old"] }), /libraryOrder.*duplicate.*old/);
  assert.throws(() => projectShowcase(source, { ...config, topics: { Games: ["typo"] } }), /Games.*unknown.*typo/);
  assert.throws(() => projectShowcase(source, { ...config, webProjects: [source[0]] }), /Duplicate project ID/);
});
