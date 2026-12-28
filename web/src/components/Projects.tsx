"use client";

import { ShareWork } from "./ShareWork";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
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

const allProjects = projectShowcase(cvData.projects_db).curated;
const companies = new Map(cvData.employers
  .filter(employer => employer.projectIds.length)
  .map(employer => [employer.id, employer]));

function companyFromHash() {
  const [section, employerId] = location.hash.split("/");
  return section === "#projects" ? companies.get(employerId) : undefined;
}

function combinedGallery(projects: Project[]): Project {
  const gallery = projects.flatMap((project) =>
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
  const [company, setCompany] = useState(companyFromHash);

  useEffect(() => {
    function followCompany() {
      const hash = location.hash;
      if (!hash || hash === "#projects" || hash.startsWith("#projects/") || hash.startsWith("#project-")) {
        setCompany(companyFromHash());
      }
    }
    window.addEventListener("hashchange", followCompany);
    return () => window.removeEventListener("hashchange", followCompany);
  }, []);

  const projects = useMemo(() => company
    ? allProjects.filter(project => company.projectIds.includes(project.id))
    : allProjects, [company]);
  const entries = useMemo(() => projects.map(project => {
    const entry = projectEntry(project);
    // Client work can appear under both the agency and the client.
    return company ? { ...entry, label: company.name } : entry;
  }), [projects, company]);
  const galleries = company ? projects : cvData.projects_db;
  const galleryItemCount = galleries.reduce((count, item) => count + (item.gallery?.length ?? 0), 0);
  const reader = useLibrary({
    ...selection, kind: "project", entries, anchor: company ? `#projects/${company.id}` : "#projects",
  });
  const { section, current, jump, closeStory } = reader;
  const project = projects[current];

  return (
    <section id="projects" ref={section} className={styles.library} onKeyDown={event => {
      if (event.key === "Escape" && !event.defaultPrevented && !document.fullscreenElement && !galleryModalState && project) closeStory();
    }}>
      <LibraryHeader reader={reader}>
        {company && (
          <div className={styles.companyFilter}>
            <a href={`#employer-${company.id}`} aria-label={`Back to ${company.name} in the experience log`}>
              <span aria-hidden="true">↑</span> Back to {company.name} ({projects.length})
            </a>
            <a href="#projects" aria-label={`Clear ${company.name} filter and show all projects`} title="Show all projects">×</a>
          </div>
        )}
      </LibraryHeader>
      <p className="sr-only" role="status">{projects.length} projects{company && ` for ${company.name}`}</p>
      <LibraryGrid reader={reader} suspended={!!galleryModalState}>
        {project && <ProjectStory key={project.id} project={project} onClose={closeStory} onJump={jump}
          onGallery={returnFocusTo => setGalleryModalState({ project, returnFocusTo })}>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <ShareWork path={`/projects/${project.id}/`} />
            {galleryItemCount > 0 && <button type="button" aria-haspopup="dialog"
              className="py-2 text-cyan hover:underline" aria-label={`Open gallery with ${galleryItemCount} project images and videos`}
              onClick={event => setGalleryModalState({ project: combinedGallery(galleries), returnFocusTo: event.currentTarget })}>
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
