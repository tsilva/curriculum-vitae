import { overrides, type Presentation } from "./project-showcase";
import type { Project } from "../types/cv";

export interface LibraryEntry {
  id: string;
  title: string;
  caption: string;
  start: string;
  label: string;
  summary: string;
  media: Presentation;
  previewOnly?: boolean;
  fallback?: string;
  links?: { source: string; homepage: string | null };
}

export function projectEntry(project: Project): LibraryEntry {
  const media = overrides[project.id];
  return {
    id: project.id, title: project.title, start: project.start, media,
    caption: media.card?.category ?? project.tldr,
    label: media.label?.split(" · ")[0] ?? project.client,
    summary: media.summary ?? project.tldr,
    fallback: `/showcase/preview-${project.id}.webp`,
  };
}
