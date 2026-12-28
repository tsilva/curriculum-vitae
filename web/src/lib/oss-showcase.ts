import type { LibraryEntry } from "./library-entry";
import settings from "../../../data/oss-showcase.json";
import githubRepos from "../data/github-data.json";
import type { GitHubRepo } from "../types/cv";
import { normalizeHttpUrl } from "./url-utils";

export type RepositoryOrder = "curated" | "recent" | "stars";

const pins = new Map(settings.pinned.map((name, index) => [name, index]));
const homepages = new Map(Object.entries(settings.homepageOverrides));
const captions = new Map(Object.entries(settings.captions));
const prints = new Set(settings.prints);

export function repositoryCard(name: string) {
  if (!prints.has(name)) return undefined;
  const path = "/showcase/oss-" + name.toLowerCase().replace(/[^a-z0-9-]/g, "-");
  return { image: path + ".webp", video: path + ".mp4" };
}

export function orderRepositories(repos: readonly GitHubRepo[], order: RepositoryOrder) {
  return [...repos].sort((a, b) => {
    if (order === "curated") {
      const rankA = pins.get(a.name) ?? pins.size;
      const rankB = pins.get(b.name) ?? pins.size;
      if (rankA !== rankB) return rankA - rankB;
    }
    if (order === "stars" && a.stars !== b.stars) return b.stars - a.stars;
    return Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || a.name.localeCompare(b.name);
  });
}

export const publicGithubRepos = orderRepositories(
  githubRepos
    .filter(repo => !repo.name.startsWith("template-") && !repo.name.startsWith("sandbox-"))
    .map(repo => {
      const override = homepages.get(repo.name);
      return override === undefined ? repo : { ...repo, homepageUrl: override };
    }),
  "curated"
);

export const relatedSites = publicGithubRepos.filter(repo =>
  repo.homepageUrl?.endsWith(".tsilva.eu") && repo.homepageUrl !== "https://www.tsilva.eu"
);

export function featuredRepositories(repos: readonly GitHubRepo[], features = settings.featured) {
  if (!repos.length) return [];
  const byName = new Map(repos.map(repo => [repo.name, repo]));
  return features.flatMap(feature => {
    // The automatic GitHub catalog excludes forks. Only explicitly featured
    // forks with a supplied year and homepage can appear outside that catalog.
    const repo = byName.get(feature.repo);
    const start = feature.start ?? repo?.createdAt.slice(0, 4);
    const homepage = normalizeHttpUrl(repo ? repo.homepageUrl : feature.forkHomepage);
    if (!start || (!repo && !homepage)) return [];
    return [{
      ...feature,
      id: repo?.id ?? feature.repo,
      start,
      homepage,
      source: repo?.url ?? `https://github.com/tsilva/${feature.repo}`,
    }];
  });
}

export interface RepositoryEntry extends LibraryEntry {
  repo?: GitHubRepo;
  links: { source: string; homepage: string | null; action?: string };
}

function repositoryEntry(repo: GitHubRepo, feature?: ReturnType<typeof featuredRepositories>[number]): RepositoryEntry {
  const card = repositoryCard(repo.name);
  return {
    repo,
    id: repo.id,
    caption: captions.get(repo.name) ?? (repo.description || repo.language || "Open source"),
    title: repo.name,
    start: feature?.start ?? repo.createdAt.slice(0, 4),
    label: feature?.label ?? repo.language ?? "Open source",
    summary: feature?.summary || repo.description || repo.name,
    previewOnly: !feature,
    links: { source: repo.url, homepage: normalizeHttpUrl(repo.homepageUrl) },
    media: {
      ...(feature ?? card),
      card,
    },
  };
}

// Keep the banner, grid and reader on a single sequence, including curated
// forks for which the GitHub collector supplies no repository statistics.
export function repositoryLibrary(repos: readonly GitHubRepo[]): RepositoryEntry[] {
  const remaining = new Map(repos.map(repo => [repo.id, repo]));
  const entries: RepositoryEntry[] = [];
  for (const feature of featuredRepositories(repos)) {
    const item = remaining.get(feature.id);
    if (item) {
      entries.push(repositoryEntry(item, feature));
      remaining.delete(feature.id);
    } else if (feature.forkHomepage && feature.homepage) {
      entries.push({
        id: feature.id, title: feature.name, start: feature.start, label: feature.label,
        caption: captions.get(feature.repo) ?? feature.label,
        summary: feature.summary, media: feature,
        links: { homepage: feature.homepage, source: feature.source, action: feature.action },
      });
    }
  }
  return [...entries, ...Array.from(remaining.values(), repo => repositoryEntry(repo))];
}
