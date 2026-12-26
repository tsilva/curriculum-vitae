import settings from "../../../data/oss-showcase.json";
import githubRepos from "../data/github-data.json";
import type { GitHubRepo } from "../types/cv";
import { normalizeHttpUrl } from "./url-utils";

export type RepositoryOrder = "curated" | "recent" | "stars";

const pins = new Map(settings.pinned.map((name, index) => [name, index]));
const homepages = new Map(Object.entries(settings.homepageOverrides));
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
