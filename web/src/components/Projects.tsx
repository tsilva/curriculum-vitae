"use client";

import dynamic from "next/dynamic";
import { useState, useMemo, useEffect, useRef, useEffectEvent, useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import type { Project } from "@/types/cv";
import { cvData } from "@/lib/cv-data";
import type { GridSelection } from "./CardGrid";
import { SlidersHorizontalIcon } from "@phosphor-icons/react/dist/ssr/SlidersHorizontal";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { CaretLeftIcon } from "@phosphor-icons/react/dist/ssr/CaretLeft";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass";
import { ArrowDownIcon } from "@phosphor-icons/react/dist/ssr/ArrowDown";
import { ProjectFeature } from "./ProjectFeature";
import { ProjectStory } from "./ProjectStory";
import { ProjectCard } from "./ProjectCard";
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

function allowPreviews() {
  if (typeof window === "undefined") return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !connection?.saveData && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Only the chosen artwork moves. The rest of the viewport dissolves in place,
// including any scroll correction made by the selection layout effect.
function transitionProject(section: HTMLElement | null, id: string, update: () => void, feature = false) {
  if (!section || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }

  const media = () => section.querySelector<HTMLElement>(
    feature ? `[data-feature="${id}"], .${styles.stage}` : `.${styles.grid} [data-card="${id}"] .${styles.art}, .${styles.stage}`
  );
  const source = media();
  const preview = source?.closest("[data-card], [data-feature]")?.querySelector("video");
  const time = preview?.currentTime;
  function swap() {
    flushSync(update);
    const target = media();
    const player = target?.querySelector("video");
    if (time && player && player.src === preview?.src) player.currentTime = time;
    return target;
  }

  if (!document.startViewTransition) {
    const target = swap();
    target?.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 220 });
    return;
  }

  const rect = source?.getBoundingClientRect();
  const visible = rect && rect.bottom > 0 && rect.top < innerHeight;
  if (visible && source) source.dataset.projectMedia = "";
  let destination: HTMLElement | null = null;
  const transition = document.startViewTransition(() => {
    destination = swap();
    if (visible && destination) destination.dataset.projectMedia = "";
  });
  // A resize, interruption or timeout can skip the animation. The finished
  // promise below still reports any failure in the actual DOM update.
  void transition.ready.catch(() => undefined);
  void transition.finished.finally(() => {
    source?.removeAttribute("data-project-media");
    destination?.removeAttribute("data-project-media");
  });
}

export function Projects({ selectedId, setSelectedId }: GridSelection) {
  const [previews, setPreviews] = useState(allowPreviews);
  const [featuredId, setFeaturedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const fromFeature = useRef(false);
  const [query, setQuery] = useState("");
  const [advanced, setAdvanced] = useState(false);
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
  const current = filtered.findIndex(project => project.id === selectedId);
  const project = filtered[current];
  const featureIndex = Math.max(0, filtered.findIndex(item => item.id === featuredId));
  const feature = filtered[featureIndex];
  const compact = !isFiltered && order === "curated" && !project && !expanded;
  // Keep the twelve shortcuts stationary while the tour advances.
  const cards = compact ? filtered.slice(1, 13) : filtered;
  const section = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const origin = useRef<{ id: string; top: number } | null>(null);
  const returning = useRef<string | null>(null);

  function clearFilters() {
    setQuery("");
    setTopic(null);
    setSelectedTechs([]);
  }

  function jump(id: string, viaFeature = false) {
    if (!library.curated.some(item => item.id === id)) return;
    if (selectedId && fromFeature.current) setFeaturedId(id);
    if (!filtered.some(item => item.id === id)) clearFilters();
    if (!selectedId) {
      fromFeature.current = viaFeature;
      const card = list.current?.querySelector<HTMLElement>(`[data-card="${id}"]`);
      const box = card?.getBoundingClientRect();
      origin.current = box && box.bottom > 0 && box.top < innerHeight ? { id, top: box.top } : null;
    }
    const hash = "#project-" + id;
    if (location.hash !== hash) {
      if (selectedId) window.history.replaceState({ projectReader: window.history.state?.projectReader }, "", hash);
      else window.history.pushState({ projectReader: true }, "", hash);
    }
    setAdvanced(false);
    if (id === selectedId) section.current?.scrollIntoView({ behavior: "instant" });
    else setSelectedId(id);
  }

  useLayoutEffect(() => {
    const id = selectedId ?? returning.current;
    returning.current = null;
    const root = list.current;
    if (!id || !root) return;
    const card = root.querySelector<HTMLElement>(`[data-card="${id}"]`);
    if (selectedId) {
      section.current?.scrollIntoView({ behavior: "instant" });
      section.current?.querySelector<HTMLElement>("[data-details]")?.focus({ preventScroll: true });
      if (card && root.clientHeight) {
        const top = card.getBoundingClientRect().top - root.getBoundingClientRect().top;
        if (top < 0 || top + card.offsetHeight > root.clientHeight) {
          root.scrollTop += top - (root.clientHeight - card.offsetHeight) / 2;
        }
      }
    } else if (fromFeature.current || !card) {
      section.current?.querySelector<HTMLElement>("[data-view-project]")?.focus({ preventScroll: true });
      section.current?.scrollIntoView({ behavior: "instant" });
    } else {
      card.focus({ preventScroll: true });
      if (origin.current?.id === id) {
        window.scrollBy({ top: card.getBoundingClientRect().top - origin.current.top, behavior: "instant" });
      } else {
        card.scrollIntoView({ block: "center", behavior: "instant" });
      }
    }
  }, [selectedId]);

  function resetResults() {
    setFeaturedId(null);
    setExpanded(false);
    clearSelection();
  }

  function clearSelection() {
    if (!selectedId) return;
    if (location.hash.startsWith("#project-")) window.history.replaceState(null, "", "#projects");
    setSelectedId(null);
  }

  function closeStory() {
    if (!selectedId) return;
    returning.current = selectedId;
    if (location.hash.startsWith("#project-") && window.history.state?.projectReader) {
      window.history.back();
    } else transitionProject(section.current, selectedId, clearSelection, fromFeature.current);
  }

  const followProject = useEffectEvent(() => {
    if (location.hash.startsWith("#project-")) jump(location.hash.slice(9));
    else if (selectedId) {
      if (!location.hash || location.hash === "#projects") {
        returning.current = selectedId;
        transitionProject(section.current, selectedId, () => setSelectedId(null), fromFeature.current);
      } else setSelectedId(null);
    }
  });

  useEffect(() => {
    followProject();
    window.addEventListener("hashchange", followProject);
    return () => window.removeEventListener("hashchange", followProject);
  }, []);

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
      <header className={styles.header}>
        <h2 className="font-[family-name:var(--font-display)] text-[clamp(16px,5.9vw,30px)] md:text-4xl font-bold text-cyan uppercase neon-glow-cyan">
          <span aria-hidden="true" className="text-magenta">&gt;</span> Projects
        </h2>
        {!project && feature && <ProjectFeature
          key={filtered.map(item => item.id).join(",")}
          projects={filtered} index={featureIndex} onSelect={setFeaturedId}
          suspended={!!galleryModalState || !!isTechBrowserOpen || advanced}
          onOpen={() => transitionProject(section.current, feature.id, () => jump(feature.id, true), true)}
        />}
        {!feature && <div className={styles.empty}>No matching projects. Try another search or reset your filters.</div>}
      </header>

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

      <div className={project ? styles.reading : undefined}>
        <div className={project ? styles.shelf : undefined}>
          {project && <div className={styles.projectNav} role="group" aria-label="Project navigation">
            <button type="button" onClick={closeStory}><ArrowLeftIcon /> Grid</button>
            <button type="button" aria-label="Previous project" disabled={filtered.length < 2}
              onClick={() => jump(filtered[(current + filtered.length - 1) % filtered.length].id)}><CaretLeftIcon /></button>
            <span>{current + 1} / {filtered.length}</span>
            <button type="button" aria-label="Next project" disabled={filtered.length < 2}
              onClick={() => jump(filtered[(current + 1) % filtered.length].id)}><CaretRightIcon /></button>
          </div>}
          <div ref={list} key={project ? "rail" : "grid"} className={project ? styles.rail : styles.grid}>
            {cards.map(item => <ProjectCard key={item.id} project={item} selected={item.id === selectedId}
              previews={previews && !galleryModalState && !isTechBrowserOpen}
              onClick={() => selectedId ? jump(item.id) : transitionProject(section.current, item.id, () => jump(item.id))} />)}
          </div>
        </div>
        {project && <ProjectStory key={project.id} project={project} onClose={closeStory} onJump={jump}
            onGallery={returnFocusTo => setGalleryModalState({ project, returnFocusTo })} />}
      </div>

      {compact && cards.length < filtered.length - 1 && (
        <button type="button" className={styles.viewAll} onClick={() => {
          flushSync(() => setExpanded(true));
          const next = list.current?.querySelectorAll<HTMLButtonElement>("[data-card]")[cards.length + 1];
          next?.focus({ preventScroll: true });
          next?.scrollIntoView({ block: "nearest", behavior: "instant" });
        }}>View all {filtered.length} projects <ArrowDownIcon /></button>
      )}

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
