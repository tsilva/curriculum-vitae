"use client";

import dynamic from "next/dynamic";
import { useState, useMemo, useEffect } from "react";
import type { Project } from "@/types/cv";
import { cvData } from "@/lib/cv-data";
import { FilterBar } from "./FilterBar";
import { ProjectCard } from "./ProjectCard";
import { ProjectShowcase } from "./ProjectShowcase";
import { TechBadge } from "./TechBadge";
import { projectShowcase, type LibraryOrder } from "@/lib/project-showcase";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";

interface GalleryOpenDetail {
  project: Project;
  returnFocusTo?: HTMLElement | null;
}

const TechBrowser = dynamic(
  () => import("./TechBrowser").then((mod) => ({ default: mod.TechBrowser })),
  { ssr: false }
);
const ProjectModal = dynamic(
  () => import("./ProjectModal").then((mod) => ({ default: mod.ProjectModal })),
  { ssr: false }
);
const GalleryModal = dynamic(
  () => import("./GalleryModal").then((mod) => ({ default: mod.GalleryModal })),
  { ssr: false }
);

const library = projectShowcase(cvData.projects_db);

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

export function Projects() {
  const [selectedTechs, setSelectedTechs] = useState<string[]>([]);
  // Keep the search query between visits, but fetch the browser only on first open.
  const [isTechBrowserOpen, setIsTechBrowserOpen] = useState<boolean | null>(null);
  const [modalProject, setModalProject] = useState<Project | null>(null);
  const [galleryModalState, setGalleryModalState] = useState<GalleryOpenDetail | null>(null);
  const [order, setOrder] = useState<LibraryOrder>("curated");
  const [topic, setTopic] = useState<string | null>(null);

  const technologies = useMemo(() => {
    const techMap: Record<string, number> = {};
    for (const project of library.newest) {
      for (const tech of project.technologies) {
        techMap[tech] = (techMap[tech] || 0) + 1;
      }
    }
    return Object.entries(techMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, []);

  const filtered = useMemo(() => {
    const category = library.topics.find(group => group.name === topic);
    return library[order].filter(project =>
      (!category || category.projects.has(project)) &&
      (!selectedTechs.length || selectedTechs.some(tech => project.technologies.includes(tech)))
    );
  }, [order, selectedTechs, topic]);

  const { visible, remaining, loadMoreRef, ITEMS_PER_PAGE } = useInfiniteScroll(filtered, [filtered]);
  const isFiltered = topic !== null || selectedTechs.length > 0;

  // Listen for gallery open events from ProjectModal
  useEffect(() => {
    const handleOpenGallery = (e: CustomEvent<GalleryOpenDetail>) => {
      setGalleryModalState(e.detail);
    };

    window.addEventListener('openProjectGallery', handleOpenGallery as EventListener);
    return () => window.removeEventListener('openProjectGallery', handleOpenGallery as EventListener);
  }, []);

  const handleTechSelect = (tech: string | null) => {
    if (tech === null) {
      setSelectedTechs([]);
    } else {
      setSelectedTechs((prev) =>
        prev.includes(tech) ? prev.filter((t) => t !== tech) : [...prev, tech]
      );
    }
  };

  return (
    <section id="projects" className="max-w-6xl mx-auto px-6 py-10 md:py-14">
      <div className="mb-5 md:mb-8 flex gap-3 items-center justify-between">
        <h2 className="font-[family-name:var(--font-display)] text-[clamp(16px,5vw,36px)] font-bold text-cyan reveal neon-glow-cyan">
          <span className="text-magenta">&gt;</span> PROJECTS_DB
        </h2>

        {galleryItemCount > 0 && (
          <button
            type="button"
            onClick={(event) =>
              setGalleryModalState({
                project: combinedGallery(),
                returnFocusTo: event.currentTarget,
              })
            }
            className="flex min-h-11 items-center gap-2 border border-[#9a355f] bg-[#261326] px-3 sm:px-4 font-[family-name:var(--font-mono)] text-xs tracking-wide uppercase text-[#ff86b3] cursor-pointer hover:border-magenta hover:bg-magenta/20"
            aria-haspopup="dialog"
            aria-label={`Open gallery with ${galleryItemCount} project images and videos`}
          >
            <span
              className="flex text-cyan"
              aria-hidden="true"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 5h16v14H4z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M8 9h2.5M7 16l3.2-3.4 2.5 2.2 2.1-2.5L18 16"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="hidden sm:inline">Open gallery</span>
          </button>
        )}
      </div>

      <ProjectShowcase
        projects={library.featured}
        onOpen={setModalProject}
        suspended={!!modalProject || !!galleryModalState || !!isTechBrowserOpen}
      />

      <FilterBar
        technologies={technologies}
        selected={selectedTechs}
        onSelect={handleTechSelect}
        onBrowseAll={() => setIsTechBrowserOpen(true)}
        sort={
          <label className="ml-auto flex items-center gap-2 font-[family-name:var(--font-mono)] text-xs text-steel-dim">
            <span className="hidden lg:inline">Sort by</span>
            <select
              aria-label="Sort project library"
              className="border border-cyan/25 bg-surface text-cool-white cursor-pointer px-2 h-[30px]"
              value={order}
              onChange={event => setOrder(event.target.value as LibraryOrder)}
            >
              <option value="curated">Curated</option>
              <option value="newest">Newest</option>
            </select>
          </label>
        }
      >
        <div className="flex items-center gap-1 sm:gap-2 max-sm:basis-full max-sm:justify-between max-sm:[&_button]:px-1.5 max-sm:[&_button]:text-[11px]">
          <span className="hidden md:inline font-[family-name:var(--font-mono)] text-xs text-steel-dim">$ filter</span>
          <TechBadge name="ALL" active={!topic && !selectedTechs.length} onClick={() => {
            setTopic(null);
            setSelectedTechs([]);
          }} />
          {library.topics.map(({ name }) => (
            <TechBadge key={name} name={name} active={topic === name}
              onClick={() => setTopic(topic === name ? null : name)} />
          ))}
        </div>
      </FilterBar>

      <div role="status" className={isFiltered ? "mt-4 font-[family-name:var(--font-mono)] text-sm text-steel-dim" : "sr-only"}>
        <span className="text-steel-dim">{"//"}</span> Displaying {visible.length}{" "}
        of {filtered.length} {isFiltered ? "matching projects" : "projects"}
        {isFiltered && (
          <span className="text-cyan ml-2">
            ({library.newest.length} total)
          </span>
        )}
        {remaining > 0 && (
          <span className="text-steel-dim ml-2">
            — {remaining} more below
          </span>
        )}
      </div>

      <div
        key={[order, topic, ...selectedTechs].join(",")}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-5"
      >
        {visible.map((project, index) => (
          <div
            key={project.id}
            className="h-full contain-layout"
            style={{
              animation: index < ITEMS_PER_PAGE
                ? `stagger-fade-in 0.4s ease-out ${index * 0.04}s both`
                : undefined,
            }}
          >
            <ProjectCard
              project={project}
              onClick={() => setModalProject(project)}
            />
          </div>
        ))}
      </div>

      {remaining > 0 && (
        <div ref={loadMoreRef} className="mt-8 py-8 text-center">
          <div className="font-[family-name:var(--font-mono)] text-sm text-steel-dim animate-pulse">
            <span className="text-cyan">...</span> Loading more projects <span className="text-cyan">...</span>
          </div>
        </div>
      )}

      {isTechBrowserOpen !== null && (
        <TechBrowser
          technologies={technologies}
          selected={selectedTechs}
          onToggle={(tech) => handleTechSelect(tech)}
          onClear={() => setSelectedTechs([])}
          onClose={() => setIsTechBrowserOpen(false)}
          isOpen={isTechBrowserOpen}
        />
      )}

      {modalProject && (
        <ProjectModal
          project={modalProject}
          onClose={() => setModalProject(null)}
        />
      )}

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
