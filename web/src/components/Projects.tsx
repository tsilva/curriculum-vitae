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
import { PlayIcon } from "@phosphor-icons/react/dist/ssr/Play";
import { StopIcon } from "@phosphor-icons/react/dist/ssr/Stop";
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
function transitionProject(section: HTMLElement | null, id: string, update: () => void) {
  if (!section || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }

  const media = () => section.querySelector<HTMLElement>(
    `.${styles.grid} [data-card="${id}"] .${styles.art}, .${styles.stage}`
  );
  const source = media();
  const preview = source?.closest("[data-card]")?.querySelector("video");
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
  const [tourId, setTourId] = useState<string | null>(null);
  const [playRun, setPlayRun] = useState(0);
  const navigation = useRef<"manual" | "play" | "advance">("manual");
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
      (!term || [project.title, overrides[project.id]?.card?.name, project.client, project.start,
        ...project.technologies].join(" ").toLowerCase().includes(term))
    );
    return order === "name" ? results.sort((a, b) => a.title.localeCompare(b.title)) : results;
  }, [order, selectedTechs, topic, query]);

  const isFiltered = topic !== null || selectedTechs.length > 0 || !!query.trim();
  const current = filtered.findIndex(project => project.id === selectedId);
  const project = filtered[current];
  const touring = !!project && tourId === project.id;
  const section = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const origin = useRef<{ id: string; top: number } | null>(null);
  const returning = useRef<string | null>(null);

  function clearFilters() {
    setQuery("");
    setTopic(null);
    setSelectedTechs([]);
  }

  function jump(id: string, mode: "manual" | "play" | "advance" = "manual") {
    if (!library.curated.some(item => item.id === id)) return;
    setTourId(mode === "manual" ? null : id);
    navigation.current = mode;
    if (!filtered.some(item => item.id === id)) clearFilters();
    if (!selectedId) {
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
    if (id === selectedId && mode !== "advance") section.current?.scrollIntoView({ behavior: "instant" });
    else setSelectedId(id);
  }

  function toggleTour() {
    if (touring) {
      section.current?.querySelector<HTMLVideoElement>("[data-details] video")?.pause();
      setTourId(null);
      return;
    }
    const first = filtered[0];
    if (!first) return;
    const start = () => {
      setPlayRun(run => run + 1);
      jump(first.id, "play");
    };
    if (project) start();
    else transitionProject(section.current, first.id, start);
  }

  function advanceDemo(video: HTMLVideoElement) {
    const rect = video.getBoundingClientRect();
    const next = filtered[current + 1];
    // Let visitors read or move to another section without pulling them back.
    if (!next || document.hidden || rect.bottom <= 0 || rect.top >= innerHeight ||
        galleryModalState || isTechBrowserOpen || advanced) {
      setTourId(null);
      return;
    }
    jump(next.id, "advance");
  }

  useLayoutEffect(() => {
    const id = selectedId ?? returning.current;
    returning.current = null;
    const root = list.current;
    if (!id || !root) return;
    const card = root.querySelector<HTMLElement>(`[data-card="${id}"]`);
    if (selectedId) {
      if (navigation.current !== "advance") {
        section.current?.scrollIntoView({ behavior: "instant" });
      }
      if (navigation.current === "manual") {
        section.current?.querySelector<HTMLElement>("[data-details]")?.focus({ preventScroll: true });
      }
      navigation.current = "manual";
      if (card && root.clientHeight) {
        const top = card.getBoundingClientRect().top - root.getBoundingClientRect().top;
        if (top < 0 || top + card.offsetHeight > root.clientHeight) {
          root.scrollTop += top - (root.clientHeight - card.offsetHeight) / 2;
        }
      }
    } else if (card) {
      card.focus({ preventScroll: true });
      if (origin.current?.id === id) {
        window.scrollBy({ top: card.getBoundingClientRect().top - origin.current.top, behavior: "instant" });
      } else {
        card.scrollIntoView({ block: "center", behavior: "instant" });
      }
    }
  }, [selectedId]);

  function clearSelection() {
    if (!selectedId) return;
    if (location.hash.startsWith("#project-")) window.history.replaceState(null, "", "#projects");
    setSelectedId(null);
  }

  function closeStory() {
    if (!selectedId) return;
    setTourId(null);
    returning.current = selectedId;
    if (location.hash.startsWith("#project-") && window.history.state?.projectReader) {
      window.history.back();
    } else transitionProject(section.current, selectedId, clearSelection);
  }

  const followProject = useEffectEvent(() => {
    if (location.hash.startsWith("#project-")) jump(location.hash.slice(9));
    else if (selectedId) {
      if (!location.hash || location.hash === "#projects") {
        returning.current = selectedId;
        transitionProject(section.current, selectedId, () => setSelectedId(null));
      } else setSelectedId(null);
    }
  });

  useEffect(() => {
    followProject();
    window.addEventListener("hashchange", followProject);
    return () => window.removeEventListener("hashchange", followProject);
  }, []);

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
        <div role="group" aria-label="Project categories" className={styles.categories}>
          <button type="button" aria-label="ALL" aria-pressed={!isFiltered}
            onClick={() => { clearSelection(); clearFilters(); }}>All</button>
          {library.topics.map(({ name }) => (
            <button type="button" key={name} aria-pressed={topic === name}
              onClick={() => { clearSelection(); setTopic(topic === name ? null : name); }}>{name}</button>
          ))}
          <button type="button" aria-label="Search and filter projects" aria-expanded={advanced}
            aria-controls="project-filters" onClick={() => setAdvanced(!advanced)}>
            <SlidersHorizontalIcon size={24} aria-hidden="true" />
          </button>
        </div>
        <button type="button" className={styles.playAll} onClick={toggleTour} disabled={!filtered.length}>
          {touring ? <><StopIcon weight="fill" aria-hidden="true" /> Stop tour</> :
            <><PlayIcon weight="fill" aria-hidden="true" /> {filtered.length === 1 ? "Play demo" : `Play all ${filtered.length}`}</>}
        </button>
      </header>

      <div id="project-filters" className={styles.filters} hidden={!advanced}>
        <input type="search" aria-label="Search projects" placeholder="Find a project" value={query}
          onChange={event => { clearSelection(); setQuery(event.target.value); }} />
        <select aria-label="Sort project library" value={order}
          onChange={event => { clearSelection(); setOrder(event.target.value as typeof order); }}>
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
        {isFiltered && <button type="button" onClick={() => { clearSelection(); clearFilters(); }}>Reset</button>}
      </div>

      <div className={project ? styles.reading : undefined}>
        <div className={project ? styles.shelf : undefined}>
          {project && <div className={styles.projectNav} role="group" aria-label="Project navigation">
            <button type="button" onClick={closeStory}><ArrowLeftIcon /> Grid</button>
            <button type="button" aria-label="Previous project" disabled={filtered.length < 2}
              onClick={() => jump(filtered[(current + filtered.length - 1) % filtered.length].id, touring ? "play" : "manual")}><CaretLeftIcon /></button>
            <span>{current + 1} / {filtered.length}</span>
            <button type="button" aria-label="Next project" disabled={filtered.length < 2}
              onClick={() => jump(filtered[(current + 1) % filtered.length].id, touring ? "play" : "manual")}><CaretRightIcon /></button>
          </div>}
          <div ref={list} key={project ? "rail" : "grid"} className={project ? styles.rail : styles.grid}>
            {filtered.map(item => <ProjectCard key={item.id} project={item} selected={item.id === selectedId}
              previews={previews && !galleryModalState && !isTechBrowserOpen}
              onClick={() => selectedId ? jump(item.id) : transitionProject(section.current, item.id, () => jump(item.id))} />)}
          </div>
        </div>
        {project && <ProjectStory key={project.id + ":" + playRun} project={project} onClose={closeStory} onJump={jump}
            tour={touring ? { advance: advanceDemo, stop: () => setTourId(null) } : undefined}
            onGallery={returnFocusTo => setGalleryModalState({ project, returnFocusTo })} />}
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
