import Image from "next/image";
import { GithubLogoIcon } from "@phosphor-icons/react/dist/ssr/GithubLogo";
import { GlobeIcon } from "@phosphor-icons/react/dist/ssr/Globe";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { useEffect, useRef, useState } from "react";
import { versionedAssetPath } from "@/lib/cache-token";
import type { LibraryEntry } from "@/lib/library-entry";
import { ProjectDate } from "./ProjectDate";
import styles from "./Projects.module.css";

function Preview({ project, src }: { project: LibraryEntry; src: string }) {
  const player = useRef<HTMLVideoElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    let active = true;
    const timeout = window.setTimeout(() => {
      if (video.paused || video.currentTime === 0) setFallback(true);
    }, 1100);
    video.defaultMuted = video.muted = true;
    void video.play().catch(() => { if (active) setFallback(true); });
    return () => {
      active = false;
      window.clearTimeout(timeout);
      video.pause();
    };
  }, [fallback]);

  if (fallback) {
    if (!project.fallback) return null;
    return <Image fill unoptimized alt="" className={styles.fallback}
      src={versionedAssetPath(project.fallback)} />;
  }
  return <video ref={player} src={versionedAssetPath(src)} muted playsInline loop aria-hidden="true"
    onError={() => setFallback(true)} onPlaying={event => { event.currentTarget.style.opacity = "1"; }} />;
}

export function ProjectCard({ project, selected, previews, onClick, inGrid }: {
  project: LibraryEntry;
  selected: boolean;
  inGrid: boolean;
  previews: boolean;
  onClick: () => void;
}) {
  const info = project.media;
  const title = info?.card?.name ?? info?.name ?? project.title;
  const cover = project.id === "crystal-clash" ? "/showcase/crystal-clash-poster.webp" : info?.card?.image;
  const [hover, setHover] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  // A click can reflow the shelf under a stationary pointer. Wait for actual movement.
  function enter(event: React.MouseEvent | React.PointerEvent) {
    if (!previews || selected || timer.current !== undefined || event.buttons ||
        ("pointerType" in event && event.pointerType === "touch")) return;
    const mouse = event.nativeEvent as MouseEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } };
    if (mouse.sourceCapabilities?.firesTouchEvents) return;
    const target = event.currentTarget;
    timer.current = window.setTimeout(() => {
      if (!document.hidden && target.matches(":hover")) setHover(true);
    }, 120);
  }

  function leave() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHover(false);
  }
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const card = (
    <button type="button" className={styles.card} data-card={project.id}
      aria-expanded={selected} aria-label={`Open details for ${project.title}`}
      onClick={onClick} onPointerMove={enter} onMouseMove={enter}
      onPointerLeave={leave} onMouseLeave={leave} onPointerCancel={leave}>
      <span className={styles.art}>
        <Image fill unoptimized src={versionedAssetPath(cover ?? "/project-cards/placeholder.svg")} alt="" />
        {hover && previews && !selected && info?.video && <Preview project={project} src={info.video} />}
      </span>
      <span className={styles.caption}>
        <strong>{title}</strong>
        <span className={styles.meta}>
          <ProjectDate year={project.start} />
          {info?.card?.category && <span> · {info.card.category}</span>}
        </span>
        <ArrowRightIcon className={styles.openCard} aria-hidden="true" size={22} />
      </span>
    </button>
  );

  if (!inGrid || !project.links) return card;
  return (
    <article aria-label={project.title} className={styles.repository}>
      {card}
      <div className={styles.quickLinks}>
        <a href={project.links.source} target="_blank" rel="noopener noreferrer"
          aria-label={`Open ${project.title} on GitHub`} title="GitHub">
          <GithubLogoIcon size={18} aria-hidden="true" />
        </a>
        {project.links.homepage && <a href={project.links.homepage} target="_blank" rel="noopener noreferrer"
          aria-label={`Open ${project.title} website`} title="Website">
          <GlobeIcon size={18} aria-hidden="true" />
        </a>}
      </div>
    </article>
  );
}
