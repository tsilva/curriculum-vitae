import Image from "next/image";
import { useEffect, useRef, useState } from "react";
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
  suspended: boolean;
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

export function ProjectFeature({ projects, kind, index, onSelect, onOpen, suspended }: FeatureProps) {
  const project = projects[index];
  const info = project.media;
  const repository = kind === "repository";
  const title = info.card?.name ?? info.name ?? project.title;
  const count = projects.length;
  const player = useRef<HTMLVideoElement>(null);
  const { media, visible, automatic } = useAutoplay();
  const [mode, setMode] = useState<"auto" | "play" | "pause" | "stopped">("auto");
  const [failed, setFailed] = useState(false);
  const showVideo = visible && !suspended && !!info.video && (mode === "auto" ? automatic : mode !== "stopped");
  const playing = showVideo && mode !== "pause";
  const toggleLabel = `${playing ? "Pause" : "Play"} ${kind} slideshow`;

  useEffect(() => {
    const video = player.current;
    if (!playing || !video) return;
    let cancelled = false;
    video.muted = true;
    void video.play().catch(() => {
      // Keep the poster and explicit play action if the browser blocks autoplay.
      if (!cancelled) setMode("stopped");
    });
    return () => {
      cancelled = true;
      video.pause();
    };
  }, [playing, project.id]);

  function step(direction: number) {
    setFailed(false);
    if (mode === "stopped") setMode("auto");
    onSelect(projects[(index + direction + count) % count].id);
  }

  return <>
    <div role="group" aria-label={repository ? "Repository navigation" : "Project navigation"} className={styles.pager}>
      <button type="button" aria-label={`Previous ${kind}`} disabled={count < 2}
        onClick={() => step(-1)}><ArrowLeftIcon /></button>
      <span>{String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
      <button type="button" aria-label={`Next ${kind}`} disabled={count < 2}
        onClick={() => step(1)}><ArrowRightIcon /></button>
      <button type="button" className={styles.playback} aria-label={toggleLabel} title={toggleLabel}
        disabled={suspended || !info.video}
        onClick={() => {
          setFailed(false);
          setMode(playing ? "pause" : "play");
        }}>
        {playing ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
      </button>
    </div>
    <section className={styles.feature} aria-label={repository ? "Featured repositories" : "Featured projects"}>
      <div className={styles.featureText}>
        <div aria-live={playing ? "off" : "polite"} aria-atomic="true">
          <span>{project.label} / {project.start}</span>
          <h3 data-long={title.length > 15}>{title}</h3>
          <p>{project.summary}</p>
        </div>
        <div className={styles.actions}>
          {project.external ? <>
            <a href={project.external.homepage} target="_blank" rel="noopener noreferrer">{project.external.action} ↗</a>
            <a href={project.external.source} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          </> : <button type="button" data-view-project onClick={onOpen}>View {kind} <ArrowRightIcon /></button>}
        </div>
      </div>
      <div ref={media} data-feature={project.id} className={styles.featureMedia} data-preview={project.previewOnly}>
        {showVideo && info.video ? (
          <video ref={player} key={project.id} aria-label={title + " preview"}
            src={versionedAssetPath(info.video)} poster={info.image && versionedAssetPath(info.image)}
            muted playsInline preload="none"
            onError={() => { setMode("stopped"); setFailed(true); }}
            onEnded={() => {
              if (!playing || document.hidden) return;
              if (count > 1) step(1);
              else setMode("stopped");
            }} />
        ) : info.image && <Image fill unoptimized src={versionedAssetPath(info.image)} alt={info.alt ?? title} />}
        {failed && <span role="alert">Video unavailable</span>}
      </div>
      <div className={styles.progress} aria-hidden="true">
        <div style={{ width: ((index + 1) / count * 100) + "%" }} />
      </div>
    </section>
  </>;
}
