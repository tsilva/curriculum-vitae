import { existsSync, readdirSync, readFileSync } from "node:fs";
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

test("every gallery asset and thumbnail has its own verified release token", () => {
  const read = (path: string) => JSON.parse(readFileSync(new URL("../../" + path, import.meta.url), "utf8"));
  const galleries: Record<string, string[]> = read("galleries-manifest.json");
  const hashes: Record<string, string> = read("data/gallery-sha256.json");
  const keys = Object.entries(galleries).flatMap(([project, files]) =>
    files.map(file => `galleries/${project}/${file}`)
  );
  assert.ok(keys.length > 0);
  assert.equal(new Set(keys).size, keys.length);
  for (const key of keys) {
    assert.match(hashes[key], /^[0-9a-f]{64}$/, key);
    assert.ok(key.split("/").length === 3 && !key.split("/").some(part =>
      !part || part === "." || part === ".." || part.includes("\\")
    ), key);
  }
  const config = read("web/vercel.json");
  assert.deepEqual(config.redirects.find((rule: { source: string }) => rule.source === "/galleries/:path*"), {
    source: "/galleries/:path*",
    destination: "https://curriculum-vitae-r2.tsilva.eu/galleries/:path*",
    permanent: false,
  });
});

test("only the fallback is public under project-cards and active cards use showcase media", () => {
  const root = new URL("../../web/public/", import.meta.url);
  assert.deepEqual(readdirSync(new URL("project-cards/", root)), ["placeholder.svg"]);
  const { overrides } = JSON.parse(readFileSync(new URL("../../data/project-showcase.json", import.meta.url), "utf8"));
  for (const { card } of Object.values(overrides) as { card?: { image: string; video?: string } }[]) {
    if (!card) continue;
    for (const path of [card.image, card.video]) {
      if (!path) continue;
      assert.match(path, /^\/showcase\/[^/]+\.(webp|mp4)$/);
      assert.ok(existsSync(new URL(path.slice(1), root)), path);
    }
  }
});

test("every project has a playable showcase demo and an animated hover fallback", () => {
  const root = new URL("../../web/public/", import.meta.url);
  const config = JSON.parse(readFileSync(new URL("../../data/project-showcase.json", import.meta.url), "utf8"));
  const projects = readdirSync(new URL("../../data/projects/", import.meta.url))
    .filter(name => name.endsWith(".md")).map(name => name.slice(0, -3));
  for (const id of [...projects, ...config.webProjects.map((p: Project) => p.id)]) {
    const { video, image, summary, card } = config.overrides[id];
    assert.ok(summary?.trim(), id);
    assert.ok(card.category?.trim(), id);
    assert.match(image, /^\/showcase\/[a-z0-9-]+\.webp$/);
    assert.ok(existsSync(new URL(image.slice(1), root)), id);
    assert.match(video, /^\/showcase\/[a-z0-9-]+\.mp4$/);
    assert.ok(existsSync(new URL(video.slice(1), root)), id);
    assert.ok(existsSync(new URL(card.image.slice(1), root)), id);
    const fallback = readFileSync(new URL(`showcase/preview-${id}.webp`, root));
    assert.ok(fallback.includes(Buffer.from("ANMF")), id);
  }
});
