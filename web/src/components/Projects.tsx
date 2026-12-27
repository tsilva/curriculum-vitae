"use client";

import dynamic from "next/dynamic";
import { Fragment, useState, useMemo, useEffect, useRef, useCallback, useLayoutEffect } from "react";
import type { Project } from "@/types/cv";
import { cvData } from "@/lib/cv-data";
import { FilterBar } from "./FilterBar";
import { ProjectStory } from "./ProjectStory";
import { ProjectCard } from "./ProjectCard";
import { ProjectShowcase } from "./ProjectShowcase";
import { TechBadge } from "./TechBadge";
import { projectShowcase, type LibraryOrder } from "@/lib/project-showcase";

interface GalleryOpenDetail {
  project: Project;
  returnFocusTo?: HTMLElement | null;
}

const TechBrowser = dynamic(
  () => import("./TechBrowser").then((mod) => ({ default: mod.TechBrowser })),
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

  const isFiltered = topic !== null || selectedTechs.length > 0;
  const toolbar = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const previousList = useRef(filtered);

  const reveal = useCallback((element: HTMLElement) => {
    const inset = (toolbar.current?.offsetHeight ?? 0) + 16;
    // Keep the selected row in view when the story fits below it.
    const spare = innerHeight - inset - element.offsetHeight - 80;
    const rowHeight = element.previousElementSibling?.getBoundingClientRect().height ?? 0;
    const peek = spare > 200 ? Math.min(spare, rowHeight + 20) : 0;
    const distance = element.getBoundingClientRect().top - inset - peek;
    const smooth = Math.abs(distance) < innerHeight * 1.5 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.focus({ preventScroll: true });
    window.scrollBy({ top: distance, behavior: smooth ? "smooth" : "instant" });
  }, []);

  const jump = useCallback((id: string) => {
    const open = document.getElementById("story-" + id);
    if (open) return reveal(open);
    if (!library.curated.some(project => project.id === id)) return;
    if (!document.getElementById("project-" + id)) {
      // Featured and related projects can fall outside the current filters.
      setTopic(null);
      setSelectedTechs([]);
    }
    window.history.replaceState(null, "", "#project-" + id);
    setSelectedId(id);
  }, [reveal]);

  useLayoutEffect(() => {
    const changed = previousList.current !== filtered;
    previousList.current = filtered;
    const panel = selectedId && document.getElementById("story-" + selectedId);
    if (panel) {
      reveal(panel);
    } else if (changed && list.current && list.current.getBoundingClientRect().top < 0) {
      window.scrollBy({
        top: list.current.getBoundingClientRect().top - (toolbar.current?.offsetHeight ?? 0) - 16,
        behavior: "instant",
      });
    }
  }, [filtered, selectedId, reveal]);

  function clearSelection() {
    if (location.hash.startsWith("#project-")) window.history.replaceState(null, "", "#projects");
    setSelectedId(null);
  }

  function closeStory() {
    const button = document.getElementById("project-" + selectedId);
    clearSelection();
    if (!button) return;
    button.focus({ preventScroll: true });
    button.closest("article")?.scrollIntoView({ block: "center", behavior: "instant" });
  }

  useEffect(() => {
    const followProject = () => {
      if (location.hash.startsWith("#project-")) jump(location.hash.slice(9));
    };
    followProject();
    window.addEventListener("hashchange", followProject);
    return () => window.removeEventListener("hashchange", followProject);
  }, [jump]);

  const handleTechSelect = (tech: string | null) => {
    clearSelection();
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
        onOpen={project => jump(project.id)}
        suspended={!!galleryModalState || !!isTechBrowserOpen}
      />

      <FilterBar
        barRef={toolbar}
        technologies={technologies}
        selected={selectedTechs}
        onSelect={handleTechSelect}
        onBrowseAll={() => setIsTechBrowserOpen(true)}
        sort={
          <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2 font-mono text-xs text-steel-dim">
            <select aria-label="Jump to project" value="" disabled={!filtered.length}
              onChange={event => jump(event.target.value)}
              className="min-w-0 w-[86px] sm:w-36 h-[30px] px-1 border border-cyan/25 bg-surface text-cyan cursor-pointer">
              <option value="" disabled>Jump to…</option>
              {filtered.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}
            </select>
            <span className="hidden lg:inline">Sort by</span>
            <select
              aria-label="Sort project library"
              className="border border-cyan/25 bg-surface text-cool-white cursor-pointer px-2 h-[30px]"
              value={order}
              onChange={event => { clearSelection(); setOrder(event.target.value as LibraryOrder); }}
            >
              <option value="curated">Curated</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        }
      >
        <div className="flex items-center gap-1 sm:gap-2 max-sm:basis-full max-sm:justify-between max-sm:[&_button]:px-1.5 max-sm:[&_button]:text-[11px]">
          <span className="hidden md:inline font-[family-name:var(--font-mono)] text-xs text-steel-dim">$ filter</span>
          <TechBadge name="ALL" active={!topic && !selectedTechs.length} onClick={() => {
            clearSelection();
            setTopic(null);
            setSelectedTechs([]);
          }} />
          {library.topics.map(({ name }) => (
            <TechBadge key={name} name={name} active={topic === name}
              onClick={() => { clearSelection(); setTopic(topic === name ? null : name); }} />
          ))}
        </div>
      </FilterBar>

      <div ref={list} className="mt-5">
        <p role="status" className={isFiltered ? "mb-4 font-mono text-sm text-steel-dim" : "sr-only"}>
          {filtered.length} {isFiltered ? "matching projects" : "projects"}
          {isFiltered && <span className="text-cyan ml-2">({library.newest.length} total)</span>}
        </p>
        {/* Dense placement fills the rest of the selected row above its full-width story. */}
        <div className="grid grid-flow-row-dense grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(project => (
            <Fragment key={project.id}>
              <ProjectCard project={project} expanded={selectedId === project.id}
                onClick={() => selectedId === project.id ? closeStory() : jump(project.id)} />
              {selectedId === project.id && (
                <ProjectStory project={project} onClose={closeStory} onJump={jump}
                  onGallery={returnFocusTo => setGalleryModalState({ project, returnFocusTo })} />
              )}
            </Fragment>
          ))}
        </div>
      </div>

      {isTechBrowserOpen !== null && (
        <TechBrowser
          technologies={technologies}
          selected={selectedTechs}
          onToggle={(tech) => handleTechSelect(tech)}
          onClear={() => handleTechSelect(null)}
          onClose={() => setIsTechBrowserOpen(false)}
          isOpen={isTechBrowserOpen}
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
