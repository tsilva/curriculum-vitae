import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight";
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

  function stop() {
    player.current?.pause();
    setRemaining(0);
    setDemo(false);
  }

  useEffect(() => {
    const video = player.current;
    if (!video) return;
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
    if (suspended) stop();
  }, [suspended]);

  function step(direction: number) {
    setFailed(false);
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
            {active ? <><StopIcon weight="fill" /> Stop {clip}</> : <><PlayIcon weight="fill" /> Play {clip}</>}
          </button>}
          {project.external ? <>
            <a href={project.external.homepage} target="_blank" rel="noopener noreferrer">{project.external.action} ↗</a>
            <a href={project.external.source} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          </> : <button type="button" data-view-project onClick={onOpen}>View {kind} <ArrowRightIcon /></button>}
        </div>
      </div>
      <div key={project.id} data-feature={project.id} className={styles.featureMedia} data-preview={project.previewOnly}>
        {active && info.video ? (
          <video ref={player} key={touring ? "tour" : "demo"} aria-label={title + " " + clip}
            src={versionedAssetPath(info.video)} poster={info.image && versionedAssetPath(info.image)}
            autoPlay muted controls playsInline
            onError={() => { stop(); setFailed(true); }}
            onEnded={() => {
              if (remaining <= 1) stop();
              else { setRemaining(remaining - 1); step(1); }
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
