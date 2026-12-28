import { cvData } from "./cv-data";
import { featuredRepositories, publicGithubRepos } from "./oss-showcase";
import { overrides, projectShowcase, type Presentation } from "./project-showcase";
import { normalizeHttpUrl } from "./url-utils";
import type { Link, Project } from "../types/cv";

export interface PortfolioPage {
  title: string;
  summary: string;
  label: string;
  media?: Presentation;
  project?: Project;
  links: Link[];
}

export const portfolioPages = new Map<string, PortfolioPage>();
for (const project of projectShowcase(cvData.projects_db).curated) {
  const media = overrides[project.id];
  portfolioPages.set(`/projects/${project.id}/`, {
    title: media?.name ?? project.title,
    label: [project.client, project.start].filter(Boolean).join(" · "),
    summary: media?.summary ?? project.tldr,
    media,
    project,
    links: project.links,
  });
}

// Include explicitly featured forks even when the automatic GitHub feed omits them.
const featured = featuredRepositories(publicGithubRepos);
for (const repo of publicGithubRepos) {
  const homepage = normalizeHttpUrl(repo.homepageUrl);
  portfolioPages.set(`/oss/${repo.name}/`, {
    title: repo.name,
    label: ["Open source", repo.language].filter(Boolean).join(" · "),
    summary: repo.description,
    links: [
      ...(homepage ? [{ label: "Project site", url: homepage }] : []),
      { label: "GitHub", url: repo.url },
    ],
  });
}
for (const media of featured) {
  portfolioPages.set(`/oss/${media.repo}/`, {
    title: media.name,
    label: "Open source · " + media.label,
    summary: media.summary,
    media,
    links: [
      ...(media.homepage && media.homepage !== media.source ? [{ label: media.action, url: media.homepage }] : []),
      { label: "GitHub", url: media.source },
    ],
  });
}
