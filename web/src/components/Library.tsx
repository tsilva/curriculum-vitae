"use client";

import { useState, useEffect, useRef, useEffectEvent, useLayoutEffect, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { LibraryEntry } from "@/lib/library-entry";
import type { GridSelection } from "./CardGrid";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { CaretLeftIcon } from "@phosphor-icons/react/dist/ssr/CaretLeft";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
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

function isReaderHash(hash: string) {
  return /^#(?:project-|repo-|projects\/[^/]+\/)/.test(hash);
}

interface LibraryOptions extends GridSelection {
  kind: "project" | "repository";
  entries: LibraryEntry[];
  anchor?: string;
}

export function useLibrary({
  kind, entries, selectedId, setSelectedId, anchor = kind === "project" ? "#projects" : "#opensource",
}: LibraryOptions) {
  const filtered = anchor.startsWith("#projects/");
  const prefix = filtered ? anchor + "/" : kind === "project" ? "#project-" : "#repo-";
  const [previews] = useState(allowPreviews);
  const [featuredId, setFeaturedId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const historyKey = `cv:viewed:${kind}`;
  const [viewed, setViewed] = useState(() => {
    try {
      return new Set<string>(JSON.parse(sessionStorage.getItem(historyKey) ?? "[]"));
    } catch {
      return new Set<string>();
    }
  });
  const fromFeature = useRef(false);
  const nativeScroll = useRef(false);
  const current = entries.findIndex(entry => entry.id === selectedId);
  const featureIndex = Math.max(0, entries.findIndex(item => item.id === featuredId));
  const feature = entries[featureIndex];
  const section = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const origin = useRef<{ id: string; top: number } | null>(null);
  const returning = useRef<string | null>(null);

  function jump(id: string, viaFeature = false) {
    if (!entries.some(item => item.id === id)) return;
    setFeaturedId(id);
    if (!viewed.has(id)) {
      const updated = new Set(viewed).add(id);
      setViewed(updated);
      try {
        sessionStorage.setItem(historyKey, JSON.stringify([...updated]));
      } catch {
        // Keep the in-memory history when storage is disabled.
      }
    }
    if (!selectedId) {
      fromFeature.current = viaFeature;
      const card = list.current?.querySelector<HTMLElement>(`[data-card="${id}"]`);
      const box = card?.getBoundingClientRect();
      origin.current = box && box.bottom > 0 && box.top < innerHeight ? { id, top: box.top } : null;
    }
    const hash = prefix + id;
    // Experience links already scroll to a fragment above the lazy library.
    // Let that scroll finish even if the reader mounts partway through it.
    nativeScroll.current = location.hash === hash && !!document.getElementById(hash.slice(1));
    if (location.hash !== hash) {
      // Switching readers replaces the previous detail. Closing then restores
      // the new library directly, without replaying the old section's scroll.
      if (!selectedId && isReaderHash(location.hash)) {
        window.history.replaceState(null, "", hash);
      } else if (selectedId) {
        window.history.replaceState({ projectReader: window.history.state?.projectReader }, "", hash);
      } else {
        window.history.pushState({ projectReader: true }, "", hash);
      }
    }
    if (id !== selectedId) setSelectedId(id);
    else if (!nativeScroll.current) section.current?.scrollIntoView({ behavior: "instant" });
  }

  useLayoutEffect(() => {
    const id = selectedId ?? returning.current;
    returning.current = null;
    const root = list.current;
    if (!id || !root) return;
    const card = root.querySelector<HTMLElement>(`[data-card="${id}"]`);
    if (selectedId) {
      if (!nativeScroll.current) section.current?.scrollIntoView({ behavior: "instant" });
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
    if (!selectedId && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const target = fromFeature.current ? section.current?.querySelector("[data-feature]") : card;
      target?.animate([
        { boxShadow: "0 0 0 2px var(--color-cyan), 0 0 18px #00fff04d" },
        { boxShadow: "0 0 0 2px transparent, 0 0 18px transparent" },
      ], { delay: 250, duration: 1100, easing: "ease-out" });
    }
  }, [selectedId]);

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
    if (location.hash.startsWith(prefix)) jump(location.hash.slice(prefix.length), filtered);
    else if (isReaderHash(location.hash)) return;
    else if (selectedId) {
      if (!location.hash || location.hash === anchor) {
        returning.current = selectedId;
        transitionProject(section.current, selectedId, () => setSelectedId(null), fromFeature.current);
      } else setSelectedId(null);
    }
  });

  useEffect(() => {
    // A company link can change the filter and the open project in one click.
    // Resolve the detail once the new company's entries are available.
    if (location.hash.startsWith(prefix)) followEntry();
    window.addEventListener("hashchange", followEntry);
    return () => window.removeEventListener("hashchange", followEntry);
  }, [prefix]);

  return { kind, entries, viewed, playingId, setPlayingId, section, list, current, selectedId,
    previews, jump, closeStory,
    featureIndex, setFeaturedId, feature };
}

type Reader = ReturnType<typeof useLibrary>;

export function LibraryHeader({ reader, children }: { reader: Reader; children?: ReactNode }) {
  const { kind, entries, section, selectedId, feature, featureIndex, setFeaturedId, jump } = reader;
  const repositories = kind === "repository";
  return (
    <header className={styles.header}>
      <h2 className="cv-heading">
        <span aria-hidden="true">&gt;</span> {repositories ? "Open_Source" : "Projects"}
      </h2>
      {children}
      {!selectedId && feature && <ProjectFeature
        kind={kind}
        projects={entries} onPlayback={reader.setPlayingId} index={featureIndex} onSelect={setFeaturedId}
        onOpen={() => transitionProject(section.current, feature.id, () => jump(feature.id, true), true)}
      />}
      {reader.entries.length === 0 && <div className={styles.empty}>No {repositories ? "repositories" : "projects"} available.</div>}
    </header>
  );
}

export function LibraryGrid({ reader, suspended = false, children }: {
  reader: Reader; suspended?: boolean; children: ReactNode;
}) {
  const { kind, entries, section, list, selectedId, current, previews, jump, closeStory } = reader;
  const reading = current >= 0;
  return (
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
          {entries.map(item => <ProjectCard inGrid={!reading} key={item.id} project={item} selected={item.id === selectedId}
            playing={!reading && item.id === reader.playingId && item.id === reader.feature.id}
            viewed={reader.viewed.has(item.id)}
            previews={previews && !suspended}
            onClick={() => selectedId ? jump(item.id) : transitionProject(section.current, item.id, () => jump(item.id))} />)}
        </div>
      </div>
      {children}
    </div>
  );
}
