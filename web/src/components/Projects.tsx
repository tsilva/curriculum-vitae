"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { projectEntry } from "@/lib/library-entry";
import { LibraryGrid, LibraryHeader, useLibrary } from "./Library";
import type { Project } from "@/types/cv";
import { cvData } from "@/lib/cv-data";
import type { GridSelection } from "./CardGrid";
import { ProjectStory } from "./ProjectStory";
import { projectShowcase } from "@/lib/project-showcase";
import styles from "./Projects.module.css";

interface GalleryOpenDetail {
  project: Project;
  returnFocusTo?: HTMLElement | null;
}

const GalleryModal = dynamic(
  () => import("./GalleryModal").then((mod) => ({ default: mod.GalleryModal })),
  { ssr: false }
);

const projects = projectShowcase(cvData.projects_db).curated;
const entries = projects.map(projectEntry);

const galleryItemCount = cvData.projects_db.reduce((count, project) => count + (project.gallery?.length ?? 0), 0);

function combinedGallery(): Project {
  const gallery = cvData.projects_db.flatMap((project) =>
    (project.gallery ?? []).map((media) => ({
      ...media,
      projectId: project.id,
      projectTitle: project.title,
      projectYear: project.start,
      projectEmoji: project.emoji,
    }))
  );

  return {
    id: "all-galleries",
    emoji: "[]",
    title: "All Project Galleries",
    tldr: "Combined project gallery stream",
    start: "",
    client: "",
    technologies: [],
    narrative: "",
    links: [],
    gallery,
  };
}

export function Projects(selection: GridSelection) {
  const [galleryModalState, setGalleryModalState] = useState<GalleryOpenDetail | null>(null);
  const reader = useLibrary({ ...selection, kind: "project", entries });
  const { section, current, jump, closeStory } = reader;
  const project = projects[current];

  return (
    <section id="projects" ref={section} className={styles.library} onKeyDown={event => {
      if (event.key === "Escape" && !event.defaultPrevented && !document.fullscreenElement && !galleryModalState && project) closeStory();
    }}>
      <LibraryHeader reader={reader} />
      <p className="sr-only" role="status">{projects.length} projects</p>
      <LibraryGrid reader={reader} suspended={!!galleryModalState}>
        {project && <ProjectStory key={project.id} project={project} onClose={closeStory} onJump={jump}
          onGallery={returnFocusTo => setGalleryModalState({ project, returnFocusTo })}>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {galleryItemCount > 0 && <button type="button" aria-haspopup="dialog"
              className="py-2 text-cyan hover:underline" aria-label={`Open gallery with ${galleryItemCount} project images and videos`}
              onClick={event => setGalleryModalState({ project: combinedGallery(), returnFocusTo: event.currentTarget })}>
              All media ({galleryItemCount})
            </button>}
          </div>
        </ProjectStory>}
      </LibraryGrid>

      {galleryModalState && (
        <GalleryModal
          project={galleryModalState.project}
          onClose={() => {
            const target = galleryModalState.returnFocusTo;
            setGalleryModalState(null);
            window.requestAnimationFrame(() => {
              target?.focus();
            });
          }}
        />
      )}
    </section>
  );
}
