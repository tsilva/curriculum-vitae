import Image from "next/image";
import { GithubLogoIcon } from "@phosphor-icons/react/dist/ssr/GithubLogo";
import { GlobeIcon } from "@phosphor-icons/react/dist/ssr/Globe";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { useEffect, useId, useRef, useState } from "react";
import { versionedAssetPath } from "@/lib/cache-token";
import type { LibraryEntry } from "@/lib/library-entry";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import styles from "./Projects.module.css";

function Preview({ project, src, leaving }: { project: LibraryEntry; src: string; leaving: boolean }) {
  const player = useRef<HTMLVideoElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const video = player.current;
    if (!video || leaving) return;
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
  }, [fallback, leaving]);

  if (fallback) {
    if (!project.fallback) return null;
    return <Image fill unoptimized alt="" className={styles.fallback} data-leaving={leaving}
      onLoad={event => { event.currentTarget.dataset.ready = "true"; }}
      src={versionedAssetPath(project.fallback)} />;
  }
  return <video ref={player} src={versionedAssetPath(src)} data-leaving={leaving} muted playsInline loop aria-hidden="true"
    onError={() => setFallback(true)} onPlaying={event => { event.currentTarget.dataset.ready = "true"; }} />;
}

export function ProjectCard({ project, selected, previews, onClick, inGrid, playing, viewed }: {
  project: LibraryEntry;
  selected: boolean;
  playing: boolean;
  viewed: boolean;
  inGrid: boolean;
  previews: boolean;
  onClick: () => void;
}) {
  const descriptionId = useId();
  const info = project.media;
  const title = info?.card?.name ?? info?.name ?? project.title;
  const cover = project.id === "crystal-clash" ? "/showcase/crystal-clash-poster.webp" : info.card?.image ?? info.image;
  const [preview, setPreview] = useState<"off" | "active" | "leaving">("off");
  const release = useRef<number | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);

  // A click can reflow the shelf under a stationary pointer. Wait for actual movement.
  function enter(event: React.MouseEvent | React.PointerEvent) {
    if (!previews || !info.video || selected || timer.current !== undefined || event.buttons ||
        ("pointerType" in event && event.pointerType === "touch")) return;
    const mouse = event.nativeEvent as MouseEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } };
    if (mouse.sourceCapabilities?.firesTouchEvents) return;
    if (preview === "leaving") {
      window.clearTimeout(release.current);
      setPreview("active");
      return;
    }
    if (preview === "active") return;
    const target = event.currentTarget;
    timer.current = window.setTimeout(() => {
      if (!document.hidden && target.matches(":hover")) setPreview("active");
    }, 220);
  }

  function leave() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    if (preview === "active") {
      setPreview("leaving");
      window.clearTimeout(release.current);
      release.current = window.setTimeout(() => setPreview("off"), 240);
    }
  }
  useEffect(() => () => {
    window.clearTimeout(timer.current);
    window.clearTimeout(release.current);
  }, []);

  const card = (
    <button type="button" className={styles.card} data-card={project.id}
      data-viewed={viewed || undefined} data-playing={playing || undefined}
      aria-describedby={descriptionId}
      aria-expanded={selected} aria-label={`Open details for ${project.title}`}
      onClick={onClick} onPointerMove={enter} onMouseMove={enter}
      onPointerLeave={leave} onMouseLeave={leave} onPointerCancel={leave}>
      <span className={styles.art}>
        <Image fill unoptimized src={versionedAssetPath(cover ?? "/project-cards/placeholder.svg")} alt="" />
        {preview !== "off" && previews && !selected && info.video &&
          <Preview project={project} src={info.video} leaving={preview === "leaving"} />}
        {playing && <span className={styles.playing} aria-hidden="true" title="Now playing"><i /><i /><i /></span>}
        {viewed && <span className={styles.viewed} aria-hidden="true" title="Viewed"><CheckIcon size={15} weight="bold" /></span>}
      </span>
      <span className={styles.caption}>
        <strong>{title}</strong>
        <span className={styles.meta} id={descriptionId}>
          {project.caption}
          {playing && <span className="sr-only">. Now playing</span>}
          {viewed && <span className="sr-only">. Viewed</span>}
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
