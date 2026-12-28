"use client";

import { useState, useEffect, useRef, useEffectEvent, useLayoutEffect, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { LibraryEntry } from "@/lib/library-entry";
import type { GridSelection } from "./CardGrid";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { CaretLeftIcon } from "@phosphor-icons/react/dist/ssr/CaretLeft";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowDownIcon } from "@phosphor-icons/react/dist/ssr/ArrowDown";
import { ProjectFeature } from "./ProjectFeature";
import { ProjectCard } from "./ProjectCard";
import styles from "./Projects.module.css";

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

interface LibraryOptions extends GridSelection {
  kind: "project" | "repository";
  entries: LibraryEntry[];
  slides?: LibraryEntry[];
  all: readonly { id: string }[];
  curated: boolean;
  clearFilters: () => void;
}

export function useLibrary({
  kind, entries, slides = entries, all, curated, clearFilters, selectedId, setSelectedId,
}: LibraryOptions) {
  const prefix = kind === "project" ? "#project-" : "#repo-";
  const anchor = kind === "project" ? "#projects" : "#opensource";
  const [advanced, setAdvanced] = useState(false);
  const [previews, setPreviews] = useState(allowPreviews);
  const [featuredId, setFeaturedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const fromFeature = useRef(false);
  const current = entries.findIndex(entry => entry.id === selectedId);
  const featureIndex = Math.max(0, slides.findIndex(item => item.id === featuredId));
  const feature = slides[featureIndex];
  const compact = curated && !selectedId && !expanded;
  // Keep the twelve shortcuts stationary while the tour advances.
  const shortcuts = entries.filter(entry => entry.id !== slides[0]?.id).slice(0, 12);
  const cards = compact ? shortcuts : entries;
  const section = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const origin = useRef<{ id: string; top: number } | null>(null);
  const returning = useRef<string | null>(null);

  function jump(id: string, viaFeature = false) {
    if (!all.some(item => item.id === id)) return;
    if (selectedId && (fromFeature.current || !shortcuts.some(item => item.id === id))) setFeaturedId(id);
    if (!entries.some(item => item.id === id)) clearFilters();
    if (!selectedId) {
      if (!viaFeature && !cards.some(item => item.id === id)) setFeaturedId(id);
      fromFeature.current = viaFeature;
      const card = list.current?.querySelector<HTMLElement>(`[data-card="${id}"]`);
      const box = card?.getBoundingClientRect();
      origin.current = box && box.bottom > 0 && box.top < innerHeight ? { id, top: box.top } : null;
    }
    const hash = prefix + id;
    if (location.hash !== hash) {
      // Switching readers replaces the previous detail. Closing then restores
      // the new library directly, without replaying the old section's scroll.
      if (!selectedId && /^#(project|repo)-/.test(location.hash)) {
        window.history.replaceState(null, "", hash);
      } else if (selectedId) {
        window.history.replaceState({ projectReader: window.history.state?.projectReader }, "", hash);
      } else {
        window.history.pushState({ projectReader: true }, "", hash);
      }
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
    if (location.hash.startsWith(prefix)) window.history.replaceState(null, "", anchor);
    setSelectedId(null);
  }

  function closeStory() {
    if (!selectedId) return;
    returning.current = selectedId;
    if (location.hash.startsWith(prefix) && window.history.state?.projectReader) {
      window.history.back();
    } else transitionProject(section.current, selectedId, clearSelection, fromFeature.current);
  }

  const followEntry = useEffectEvent(() => {
    if (location.hash.startsWith(prefix)) jump(location.hash.slice(prefix.length));
    else if (/^#(project|repo)-/.test(location.hash)) return;
    else if (selectedId) {
      if (!location.hash || location.hash === anchor) {
        returning.current = selectedId;
        transitionProject(section.current, selectedId, () => setSelectedId(null), fromFeature.current);
      } else setSelectedId(null);
    }
  });

  useEffect(() => {
    followEntry();
    window.addEventListener("hashchange", followEntry);
    return () => window.removeEventListener("hashchange", followEntry);
  }, []);

  const next = compact && entries.find(entry => entry.id !== slides[0]?.id && !shortcuts.includes(entry));

  function showAll() {
    if (!next) return;
    flushSync(() => setExpanded(true));
    const target = list.current?.querySelector<HTMLButtonElement>(`[data-card="${next.id}"]`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }

  return { kind, entries, slides, section, list, cards, current, selectedId,
    advanced, setAdvanced, previews, setPreviews, jump, closeStory, resetResults,
    featureIndex, setFeaturedId, feature, showAll, hasMore: !!next };
}

type Reader = ReturnType<typeof useLibrary>;

export function LibraryHeader({ reader, suspended = false }: { reader: Reader; suspended?: boolean }) {
  const { kind, slides, section, selectedId, advanced, feature, featureIndex, setFeaturedId, jump } = reader;
  const repositories = kind === "repository";
  return (
    <header className={styles.header}>
      <h2 className="font-[family-name:var(--font-display)] text-[clamp(16px,5.9vw,30px)] md:text-4xl font-bold text-cyan uppercase neon-glow-cyan">
        <span aria-hidden="true" className="text-magenta">&gt;</span> {repositories ? "Open_Source" : "Projects"}
      </h2>
      {!selectedId && feature && <ProjectFeature
        kind={kind} key={slides.map(item => item.id).join(",")}
        projects={slides} index={featureIndex} onSelect={setFeaturedId}
        suspended={suspended || advanced}
        onOpen={() => transitionProject(section.current, feature.id, () => jump(feature.id, true), true)}
      />}
      {reader.entries.length === 0 && <div className={styles.empty}>No matching {repositories ? "repositories" : "projects"}. Try another search or reset your filters.</div>}
    </header>
  );
}

export function LibraryGrid({ reader, suspended = false, children }: {
  reader: Reader; suspended?: boolean; children: ReactNode;
}) {
  const { kind, entries, section, list, selectedId, current, cards, previews, jump, closeStory, hasMore, showAll } = reader;
  const reading = current >= 0;
  return <>
    <div className={reading ? styles.reading : undefined}>
      <div className={reading ? styles.shelf : undefined}>
        {reading && <div className={styles.projectNav} role="group" aria-label={kind === "repository" ? "Repository navigation" : "Project navigation"}>
          <button type="button" onClick={closeStory}><ArrowLeftIcon /> Grid</button>
          <button type="button" aria-label={`Previous ${kind}`} disabled={entries.length < 2}
            onClick={() => jump(entries[(current + entries.length - 1) % entries.length].id)}><CaretLeftIcon /></button>
          <span>{current + 1} / {entries.length}</span>
          <button type="button" aria-label={`Next ${kind}`} disabled={entries.length < 2}
            onClick={() => jump(entries[(current + 1) % entries.length].id)}><CaretRightIcon /></button>
        </div>}
        <div ref={list} key={reading ? "rail" : "grid"} className={reading ? styles.rail : styles.grid}>
          {cards.map(item => <ProjectCard inGrid={!reading} key={item.id} project={item} selected={item.id === selectedId}
            previews={previews && !suspended}
            onClick={() => selectedId ? jump(item.id) : transitionProject(section.current, item.id, () => jump(item.id))} />)}
        </div>
      </div>
      {children}
    </div>
    {hasMore && (
      <button type="button" className={styles.viewAll} onClick={showAll}>
        View all {entries.length} {kind === "project" ? "projects" : "repositories"} <ArrowDownIcon />
      </button>
    )}
  </>;
}
