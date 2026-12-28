import settings from "../../../data/project-showcase.json";
import type { Project } from "../types/cv";

export type LibraryOrder = "curated" | "newest";

export interface Presentation {
  name?: string;
  label?: string;
  summary?: string;
  image?: string;
  video?: string;
  card?: { image: string; category?: string; video?: string; name?: string; summary?: string };
  alt?: string;
  layout?: string;
  accent?: string;
  detailTechnologies?: string[];
}

export const overrides: Record<string, Presentation> = settings.overrides;

// Keep the generated CV and its chronological gallery stream intact.
export function projectShowcase(projects: Project[], config: {
  featured: string[];
  libraryOrder: string[];
  topics?: Record<string, string[]>;
  webProjects: Project[];
} = settings) {
  const newest: Project[] = [...projects, ...config.webProjects].sort(
    (a, b) => Number(b.start) - Number(a.start) || a.title.localeCompare(b.title)
  );
  const byId = new Map(newest.map(project => [project.id, project]));
  if (byId.size !== newest.length) throw new Error("Duplicate project ID in project-showcase.json or data/projects");

  function resolve(ids: string[], list: string) {
    const seen = new Set<string>();
    return ids.map(id => {
      const project = byId.get(id);
      if (!project || seen.has(id)) {
        throw new Error(`project-showcase.json: ${list} has ${project ? "duplicate" : "unknown"} project "${id}"`);
      }
      seen.add(id);
      return project;
    });
  }

  const featured = resolve(config.featured, "featured");
  const pinned = resolve(config.libraryOrder, "libraryOrder");
  const curated = [...pinned, ...newest.filter(project => !pinned.includes(project))];
  const topics = Object.entries(config.topics ?? {}).map(([name, ids]) => ({
    name, projects: new Set(resolve(ids, name)),
  }));
  return { featured, curated, newest, topics };
}
