import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { PauseIcon } from "@phosphor-icons/react/dist/ssr/Pause";
import { PlayIcon } from "@phosphor-icons/react/dist/ssr/Play";
import { versionedAssetPath } from "@/lib/cache-token";
import type { LibraryEntry } from "@/lib/library-entry";
import styles from "./Projects.module.css";

interface FeatureProps {
  projects: LibraryEntry[];
  kind: "project" | "repository";
  index: number;
  onSelect: (id: string) => void;
  onOpen: () => void;
  onPlayback: (id: string | null) => void;
}

// Observe the banner, not the video. An offscreen banner should never request its clip.
function useAutoplay() {
  const media = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [automatic, setAutomatic] = useState(false);

  useEffect(() => {
    const target = media.current;
    if (!target || !window.IntersectionObserver) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
    let inView = false;
    function update() {
      setVisible(inView && !document.hidden);
      setAutomatic(!motion.matches && !connection?.saveData);
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.4;
      update();
    }, { threshold: 0.4 });
    observer.observe(target);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", update);
    connection?.addEventListener("change", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", update);
      connection?.removeEventListener("change", update);
    };
  }, []);

  return { media, visible, automatic };
}

function featureTitle(entry: LibraryEntry) {
  return entry.media.card?.name ?? entry.media.name ?? entry.title;
}

function FeatureCopy({ entry }: { entry: LibraryEntry }) {
  const title = featureTitle(entry);
  return <>
    <span>{entry.label} / {entry.start}</span>
    <h3 data-long={title.length > 15}>{title}</h3>
    <p>{entry.summary}</p>
  </>;
}

export function ProjectFeature({ projects, kind, index, onSelect, onOpen, onPlayback }: FeatureProps) {
  const project = projects[index];
  const info = project.media;
  const repository = kind === "repository";
  const title = featureTitle(project);
  const count = projects.length;
  const player = useRef<HTMLVideoElement>(null);
  const banner = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const [outgoing, setOutgoing] = useState<LibraryEntry | null>(null);
  const [ready, setReady] = useState(false);
  const previousLayout = useRef<{ height: number; textTop: number; actionTop: number } | null>(null);
  const { media, visible, automatic } = useAutoplay();
  const [mode, setMode] = useState<"auto" | "play" | "pause" | "stopped">("auto");
  const [failed, setFailed] = useState(false);
  const showVideo = visible && !!info.video && (mode === "auto" ? automatic : mode !== "stopped");
  const playing = showVideo && mode !== "pause";
  // An offscreen banner unmounts both videos and loses the captured final frame.
  if (outgoing && (!playing || !automatic)) setOutgoing(null);
  const toggleLabel = `${playing ? "Pause" : "Play"} ${kind} slideshow`;

  useEffect(() => {
    const video = player.current;
    if (!playing || !video) return;
    let cancelled = false;
    video.muted = true;
    void video.play().catch(() => {
      // Keep the poster and explicit play action if the browser blocks autoplay.
      if (!cancelled) { setOutgoing(null); setMode("stopped"); }
    });
    return () => {
      cancelled = true;
      onPlayback(null);
      video.pause();
    };
  }, [playing, project.id, onPlayback]);

  // Measure only when advancing. Different line counts can move both the
  // centered description and its button, even if the banner height stays fixed.
  useLayoutEffect(() => {
    const before = previousLayout.current;
    previousLayout.current = null;
    const section = banner.current;
    const buttonRow = actions.current;
    const text = copy.current;
    if (!before || !section || !text || !buttonRow) return;
    const after = section.getBoundingClientRect();
    const textOffset = before.textTop - (text.getBoundingClientRect().top - after.top);
    const actionOffset = before.actionTop - (buttonRow.getBoundingClientRect().top - after.top);
    const timing = { duration: 420, easing: "cubic-bezier(.22,.7,.25,1)" };
    const resize = section.animate([{ height: before.height + "px" }, { height: after.height + "px" }], timing);
    const move = (element: HTMLElement, offset: number) =>
      element.animate([{ transform: `translateY(${offset}px)` }, { transform: "none" }], timing);
    const shiftText = move(text, textOffset);
    const shiftActions = move(buttonRow, actionOffset);
    return () => { resize.cancel(); shiftText.cancel(); shiftActions.cancel(); };
  }, [project.id]);

  useEffect(() => {
    if (!outgoing) return;
    // Release the last frame even if the new clip stalls or animations are disabled.
    const timer = window.setTimeout(() => setOutgoing(null), 2000);
    return () => window.clearTimeout(timer);
  }, [outgoing]);

  function step(direction: number, automaticAdvance = false) {
    let next = (index + direction + count) % count;
    if (automaticAdvance) {
      // Unillustrated repositories still have a card and a manual slide.
      while (next !== index && !projects[next].media.video) next = (next + direction + count) % count;
      if (next === index) { setMode("stopped"); return; }
    }
    const section = banner.current;
    const buttonRow = actions.current;
    const text = copy.current;
    const blend = automaticAdvance && automatic;
    if (blend && section && text && buttonRow) {
      const rect = section.getBoundingClientRect();
      previousLayout.current = {
        height: rect.height,
        textTop: text.getBoundingClientRect().top - rect.top,
        actionTop: buttonRow.getBoundingClientRect().top - rect.top,
      };
    }
    setOutgoing(blend ? project : null);
    setReady(false);
    setFailed(false);
    if (mode === "stopped") setMode("auto");
    onSelect(projects[next].id);
  }

  return <>
    <div role="group" aria-label={repository ? "Repository navigation" : "Project navigation"} className={styles.pager}>
      <button type="button" aria-label={`Previous ${kind}`} disabled={count < 2}
        onClick={() => step(-1)}><ArrowLeftIcon /></button>
      <span>{String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
      <button type="button" aria-label={`Next ${kind}`} disabled={count < 2}
        onClick={() => step(1)}><ArrowRightIcon /></button>
      <button type="button" className={styles.playback} aria-label={toggleLabel} title={toggleLabel}
        disabled={!info.video}
        onClick={() => {
          setFailed(false);
          setMode(playing ? "pause" : "play");
        }}>
        {playing ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
      </button>
    </div>
    <section ref={banner} className={styles.feature} data-changing={outgoing ? true : undefined}
      aria-label={repository ? "Featured repositories" : "Featured projects"}>
      <div className={styles.featureText}>
        <div ref={copy} className={styles.featureCopy} aria-live={playing ? "off" : "polite"} aria-atomic="true">
          <div><FeatureCopy entry={project} /></div>
          {outgoing && <div aria-hidden="true"><FeatureCopy entry={outgoing} /></div>}
        </div>
        <div ref={actions} className={styles.actions}>
          <button type="button" data-view-project onClick={onOpen}>View {kind} <ArrowRightIcon /></button>
        </div>
      </div>
      <div ref={media} data-feature={project.id} className={styles.featureMedia}>
        {showVideo ? [project, outgoing].map((entry, i) => {
          if (!entry?.media.video) return null;
          const current = i === 0;
          const { image, video } = entry.media;
          return <video key={entry.id} ref={current ? player : null}
            aria-label={current ? title + " preview" : undefined} aria-hidden={current ? undefined : true}
            data-clip={entry.id} data-preview={entry.previewOnly} data-fading={!current && ready}
            src={versionedAssetPath(video)} poster={image && versionedAssetPath(image)}
            muted playsInline preload="none"
            onPlaying={current ? () => {
              if (playing) onPlayback(project.id);
              if (outgoing) setReady(true);
            } : undefined}
            onWaiting={current ? () => onPlayback(null) : undefined}
            onPause={current ? () => onPlayback(null) : undefined}
            onAnimationEnd={current ? undefined : () => setOutgoing(null)}
            onError={current ? () => { setOutgoing(null); setMode("stopped"); setFailed(true); } : undefined}
            onEnded={current ? () => {
              if (!playing || document.hidden) return;
              if (count > 1) step(1, true);
              else setMode("stopped");
            } : undefined} />;
        }) : <Image fill unoptimized data-clip={project.id} data-preview={project.previewOnly}
          src={versionedAssetPath(info.image ?? "/project-cards/placeholder.svg")} alt={info.alt ?? title} />}
        {failed && <span role="alert">Video unavailable</span>}
      </div>
    </section>
  </>;
}
