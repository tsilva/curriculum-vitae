"use client";

import dynamic from "next/dynamic";
import { useState, useMemo } from "react";
import { projectEntry } from "@/lib/library-entry";
import { LibraryGrid, LibraryHeader, useLibrary } from "./Library";
import type { Project } from "@/types/cv";
import { cvData } from "@/lib/cv-data";
import type { GridSelection } from "./CardGrid";
import { SlidersHorizontalIcon } from "@phosphor-icons/react/dist/ssr/SlidersHorizontal";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass";
import { ProjectStory } from "./ProjectStory";
import { projectShowcase, overrides, type LibraryOrder } from "@/lib/project-showcase";
import styles from "./Projects.module.css";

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

export function Projects(selection: GridSelection) {
  const [query, setQuery] = useState("");
  const [selectedTechs, setSelectedTechs] = useState<string[]>([]);
  // Keep the search query between visits, but fetch the browser only on first open.
  const [isTechBrowserOpen, setIsTechBrowserOpen] = useState<boolean | null>(null);
  const [galleryModalState, setGalleryModalState] = useState<GalleryOpenDetail | null>(null);
  const [order, setOrder] = useState<LibraryOrder | "name">("curated");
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
    const term = query.trim().toLowerCase();
    const results = library[order === "name" ? "curated" : order].filter(project =>
      (!category || category.projects.has(project)) &&
      (!selectedTechs.length || selectedTechs.some(tech => project.technologies.includes(tech))) &&
      (!term || [project.title, overrides[project.id]?.card?.name, overrides[project.id]?.card?.category, project.client, project.start,
        ...project.technologies].join(" ").toLowerCase().includes(term))
    );
    return order === "name" ? results.sort((a, b) => a.title.localeCompare(b.title)) : results;
  }, [order, selectedTechs, topic, query]);

  const isFiltered = topic !== null || selectedTechs.length > 0 || !!query.trim();
  function clearFilters() {
    setQuery("");
    setTopic(null);
    setSelectedTechs([]);
  }

  const reader = useLibrary({
    ...selection, kind: "project", all: library.curated, entries: filtered.map(projectEntry),
    curated: !isFiltered && order === "curated", clearFilters,
  });
  const { section, advanced, setAdvanced, previews, setPreviews, resetResults, jump, closeStory } = reader;
  const project = filtered[reader.current];
  const suspended = !!galleryModalState || !!isTechBrowserOpen;

  const handleTechSelect = (tech: string | null) => {
    resetResults();
    if (tech === null) {
      setSelectedTechs([]);
    } else {
      setSelectedTechs((prev) =>
        prev.includes(tech) ? prev.filter((t) => t !== tech) : [...prev, tech]
      );
    }
  };

  return (
    <section id="projects" ref={section} className={styles.library}
      onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented || document.fullscreenElement ||
            galleryModalState || isTechBrowserOpen) return;
        if (advanced) setAdvanced(false);
        else if (project) closeStory();
      }}>
      <LibraryHeader reader={reader} suspended={suspended} />

      <div className={styles.toolbar}>
        <div role="group" aria-label="Project categories" className={styles.categories}>
          <button type="button" aria-label="ALL" aria-pressed={!isFiltered}
            onClick={() => { resetResults(); clearFilters(); }}>All</button>
          {library.topics.map(({ name }) => (
            <button type="button" key={name} aria-pressed={topic === name}
              onClick={() => { resetResults(); setTopic(topic === name ? null : name); }}>{name}</button>
          ))}
          <button type="button" aria-label="Search and filter projects" aria-expanded={advanced}
            aria-controls="project-filters" onClick={() => setAdvanced(!advanced)}>
            <SlidersHorizontalIcon size={24} aria-hidden="true" />
          </button>
        </div>
        <label className={styles.search}>
          <MagnifyingGlassIcon aria-hidden="true" size={20} />
          <input type="search" aria-label="Search projects" placeholder="Find a project" value={query}
            onChange={event => { resetResults(); setQuery(event.target.value); }} />
        </label>
      </div>
      <div id="project-filters" className={styles.filters} hidden={!advanced}>
        <select aria-label="Sort project library" value={order}
          onChange={event => { resetResults(); setOrder(event.target.value as typeof order); }}>
          <option value="curated">Curated</option>
          <option value="newest">Newest first</option>
          <option value="name">A to Z</option>
        </select>
        <button type="button" onClick={() => setIsTechBrowserOpen(true)}>Browse all tech [{technologies.length}]</button>
        <button type="button" aria-pressed={previews} onClick={() => setPreviews(!previews)}>
          {previews ? "Disable" : "Enable"} hover previews
        </button>
        <select aria-label="Jump to project" value="" disabled={!filtered.length} onChange={event => jump(event.target.value)}>
          <option value="" disabled>Jump to…</option>
          {filtered.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        {galleryItemCount > 0 && <button type="button" aria-haspopup="dialog"
          aria-label={`Open gallery with ${galleryItemCount} project images and videos`}
          onClick={event => setGalleryModalState({ project: combinedGallery(), returnFocusTo: event.currentTarget })}>
          All media ({galleryItemCount})
        </button>}
      </div>
      <div className={isFiltered ? styles.matches : "sr-only"}>
        <p role="status">{filtered.length} {isFiltered ? "matching projects" : "projects"}
          {isFiltered && <span> ({library.newest.length} total)</span>}
        </p>
        {selectedTechs.map(tech => <button key={tech} type="button" aria-label={`Remove ${tech} filter`}
          onClick={() => handleTechSelect(tech)}>{tech} ×</button>)}
        {isFiltered && <button type="button" onClick={() => { resetResults(); clearFilters(); }}>Reset</button>}
      </div>

      <LibraryGrid reader={reader} suspended={suspended}>
        {project && <ProjectStory key={project.id} project={project} onClose={closeStory} onJump={jump}
            onGallery={returnFocusTo => setGalleryModalState({ project, returnFocusTo })} />}
      </LibraryGrid>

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
