import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { PauseIcon } from "@phosphor-icons/react/dist/ssr/Pause";
import { PlayIcon } from "@phosphor-icons/react/dist/ssr/Play";
import { StopIcon } from "@phosphor-icons/react/dist/ssr/Stop";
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
function useAutoplay(id: string) {
  const media = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const target = media.current;
    if (!target || !window.IntersectionObserver) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
    let visible = false;
    function update() {
      setEnabled(visible && !document.hidden && !motion.matches && !connection?.saveData);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.4;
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
  }, [id]);

  return { media, enabled };
}

export function ProjectFeature({ projects, kind, index, onSelect, onOpen, suspended }: FeatureProps) {
  const project = projects[index];
  const info = project.media;
  const repository = kind === "repository";
  const clip = project.previewOnly ? "preview" : "demo";
  const title = info.card?.name ?? info.name ?? project.title;
  const count = projects.length;
  const player = useRef<HTMLVideoElement>(null);
  const [demo, setDemo] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [failed, setFailed] = useState(false);
  const touring = remaining > 0;
  const active = demo || touring;
  const { media, enabled } = useAutoplay(project.id);
  const [stopped, setStopped] = useState(false);
  const [paused, setPaused] = useState(false);
  const preview = !active && enabled && !suspended && !stopped && !!info.video;

  useEffect(() => {
    const video = player.current;
    if (!preview || !video || paused) return;
    let cancelled = false;
    video.muted = true;
    void video.play().catch(() => {
      // Keep the poster and explicit play action if the browser blocks autoplay.
      if (!cancelled) setStopped(true);
    });
    return () => {
      cancelled = true;
      video.pause();
    };
  }, [preview, paused, project.id]);

  function stop() {
    player.current?.pause();
    setStopped(true);
    setRemaining(0);
    setDemo(false);
  }

  useEffect(() => {
    const video = player.current;
    if (!active || !video) return;
    const visibility = () => { if (document.hidden) stop(); };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop();
    });
    observer.observe(video);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [active, project.id]);

  useEffect(() => {
    if (suspended && player.current?.controls) stop();
  }, [suspended]);

  function step(direction: number) {
    setFailed(false);
    setStopped(false);
    setPaused(false);
    setDemo(false);
    onSelect(projects[(index + direction + count) % count].id);
  }

  return <>
    <div role="group" aria-label={repository ? "Repository navigation" : "Project navigation"} className={styles.pager}>
      <button type="button" aria-label={`Previous ${kind}`} disabled={count < 2}
        onClick={() => step(-1)}><ArrowLeftIcon /></button>
      <span>{String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
      <button type="button" aria-label={`Next ${kind}`} disabled={count < 2}
        onClick={() => step(1)}><ArrowRightIcon /></button>
      {count > 1 && <button type="button" className={styles.playAll}
        onClick={() => {
          if (touring) stop();
          else {
            setFailed(false);
            setDemo(false);
            setRemaining(count);
          }
        }}>
        {touring ? <><StopIcon weight="fill" /> Stop tour</> : <><PlayIcon weight="fill" /> Play all {count}</>}
      </button>}
    </div>
    <section className={styles.feature} aria-label={repository ? "Featured repositories" : "Featured projects"}>
      <div className={styles.featureText}>
        <div aria-live="polite" aria-atomic="true">
          <span>{project.label} / {project.start}</span>
          <h3 data-long={title.length > 15}>{title}</h3>
          <p>{project.summary}</p>
        </div>
        <div className={styles.actions}>
          {!touring && <button type="button" className={styles.playAll} onClick={() => {
            if (active) stop();
            else { setFailed(false); setDemo(true); }
          }}>
            {active ? <><StopIcon weight="fill" /> Stop {clip}</> : <><PlayIcon weight="fill" /> {preview ? "Full" : "Play"} {clip}</>}
          </button>}
          {project.external ? <>
            <a href={project.external.homepage} target="_blank" rel="noopener noreferrer">{project.external.action} ↗</a>
            <a href={project.external.source} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          </> : <button type="button" data-view-project onClick={onOpen}>View {kind} <ArrowRightIcon /></button>}
        </div>
      </div>
      <div ref={media} key={project.id} data-feature={project.id} className={styles.featureMedia} data-preview={project.previewOnly}>
        {active && info.video ? (
          <video ref={player} key={touring ? "tour" : "demo"} aria-label={title + " " + clip}
            src={versionedAssetPath(info.video)} poster={info.image && versionedAssetPath(info.image)}
            autoPlay muted controls playsInline
            onError={() => { stop(); setFailed(true); }}
            onEnded={() => {
              if (remaining <= 1) stop();
              else { setRemaining(remaining - 1); step(1); }
            }} />
        ) : preview && info.video ? <>
          <video ref={player} key="preview" className={styles.bannerLoop} aria-label={title + " preview"}
            src={versionedAssetPath(info.video)} poster={info.image && versionedAssetPath(info.image)}
            muted loop playsInline onError={() => setStopped(true)} />
          <button type="button" className={styles.pauseLoop}
            aria-label={`${paused ? "Resume" : "Pause"} ${title} preview`} onClick={() => setPaused(!paused)}>
            {paused ? <PlayIcon weight="fill" /> : <PauseIcon weight="fill" />}
          </button>
        </> : info.image && <Image fill unoptimized src={versionedAssetPath(info.image)} alt={info.alt ?? title} />}
        {failed && <span role="alert">Video unavailable</span>}
      </div>
      <div className={styles.progress} aria-hidden="true">
        <div style={{ width: ((index + 1) / count * 100) + "%" }} />
      </div>
    </section>
  </>;
}
