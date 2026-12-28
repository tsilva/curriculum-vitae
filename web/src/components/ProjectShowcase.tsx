"use client";

import Image from "next/image";
import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { versionedAssetPath } from "@/lib/cache-token";
import type { featuredRepositories } from "@/lib/oss-showcase";
import { overrides, type Presentation } from "@/lib/project-showcase";
import type { Project } from "@/types/cv";
import styles from "./ProjectShowcase.module.css";

function PlaybackIcon({ playing }: { playing: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d={playing ? "M5 3h3v14H5zM12 3h3v14h-3z" : "M5 3L17 10L5 17Z"} />
    </svg>
  );
}

function Preview({ src, playing, onChange }: {
  src: string;
  playing: boolean;
  onChange: (playing: boolean) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!playing) {
      video.pause();
      return;
    }
    // Restore the cover if the browser blocks muted playback.
    let active = true;
    video.play().catch(() => {
      if (active) onChange(false);
    });
    return () => { active = false; };
  }, [playing, onChange]);

  if (failed) return null;
  return (
    <>
      <video ref={ref} src={playing || ready ? src : undefined} muted playsInline loop preload="none" aria-hidden="true"
        data-starting={playing && !ready} data-ready={ready} onPlaying={() => setReady(true)} onError={() => setFailed(true)} />
      <button type="button" className={styles.preview} aria-label={playing ? "Pause preview" : "Play preview"}
        onClick={() => onChange(!playing)}>
        <PlaybackIcon playing={playing} />
      </button>
    </>
  );
}

interface Slide {
  path: string;
  id: string;
  name: string;
  label: string;
  start: string;
  media: Presentation;
  gallery?: Project["gallery"];
  emoji: string;
  description: ReactNode;
  actions: (pause: () => void) => ReactNode;
}

function Cover({ project, children }: { project: Slide; children?: ReactNode }) {
  const [failed, setFailed] = useState(false);
  const { image, alt, layout } = project.media;
  const gallery = project.gallery ?? [];
  const src = image ? versionedAssetPath(image) :
    gallery.find(item => item.type === "image")?.path ?? gallery.find(item => item.thumbnail)?.thumbnail;

  return (
    <div className={styles.cover} data-layout={layout}>
      {src && !failed ? (
        <Image src={src} alt={alt ?? project.name} fill unoptimized onError={() => setFailed(true)} />
      ) : (
        <span aria-hidden="true">{project.emoji}</span>
      )}
      {children}
    </div>
  );
}

interface ShowcaseProps {
  projects: Project[];
  onOpen: (project: Project) => void;
  suspended: boolean;
}

export const ProjectShowcase = memo(function ProjectShowcase({ projects, onOpen, suspended }: ShowcaseProps) {
  const slides: Slide[] = projects.map(project => {
    const info = overrides[project.id] ?? {};
    return {
      path: `/projects/${project.id}/`,
      id: project.id,
      name: info.name ?? project.title,
      start: project.start,
      label: info.label ?? project.client,
      emoji: project.emoji,
      gallery: project.gallery,
      media: info,
      description: info.summary ? <p>{info.summary}</p> : <p dangerouslySetInnerHTML={{ __html: project.tldr }} />,
      actions: pause => (
        <button type="button" className={styles.open} onClick={() => {
          pause();
          onOpen(project);
        }}>View project <span aria-hidden="true">→</span></button>
      ),
    };
  });
  return <Showcase projects={slides} label="Featured projects" suspended={suspended} />;
});

export const RepositoryShowcase = memo(function RepositoryShowcase({ repositories, suspended }: {
  repositories: ReturnType<typeof featuredRepositories>;
  suspended: boolean;
}) {
  const slides: Slide[] = repositories.map(repo => ({
    path: `/oss/${repo.repo}/`,
    id: repo.id,
    name: repo.name,
    label: repo.label,
    start: repo.start,
    emoji: "⌘",
    media: repo,
    description: <p>{repo.summary}</p>,
    actions: pause => (
      <div className={styles.actions}>
        {repo.homepage && (
          <a className={styles.open} href={repo.homepage} target="_blank" rel="noopener noreferrer" onClick={pause}>
            {repo.action} <span aria-hidden="true">↗</span>
          </a>
        )}
        <a className={repo.homepage ? styles.source : styles.open} href={repo.source} target="_blank" rel="noopener noreferrer" onClick={pause}>
          GitHub <span aria-hidden="true">↗</span>
        </a>
      </div>
    ),
  }));
  return <Showcase projects={slides} label="Featured open source projects" suspended={suspended} />;
});

function Showcase({ projects, label, suspended }: { projects: Slide[]; label: string; suspended: boolean }) {
  const root = useRef<HTMLElement>(null);
  const segments = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [saveData, setSaveData] = useState(false);
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const multiple = projects.length > 1;
  const current = projects[index];

  useEffect(() => {
    if (!root.current) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const updatePreference = () => {
      setSaveData(!!connection?.saveData);
      setPlaying(multiple && !motion.matches);
      setPreviewPlaying(!motion.matches && !connection?.saveData);
    };
    let inView = false;
    const updateVisibility = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(entries => {
      inView = entries[entries.length - 1].intersectionRatio >= 0.35;
      updateVisibility();
    }, { threshold: 0.35 });
    observer.observe(root.current);
    updatePreference();
    motion.addEventListener("change", updatePreference);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", updatePreference);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, [multiple]);

  useEffect(() => {
    const strip = segments.current;
    const button = strip?.children[index];
    if (!strip || !button) return;
    // Scroll only the strip. Autoplay must never move the page.
    const { left, right } = strip.getBoundingClientRect();
    const target = button.getBoundingClientRect();
    if (target.left < left) strip.scrollLeft += target.left - left;
    else if (target.right > right) strip.scrollLeft += target.right - right;
  }, [index]);

  function choose(next: number) {
    const selected = (next + projects.length) % projects.length;
    setPlaying(false);
    setIndex(selected);
    if (segments.current?.contains(document.activeElement)) {
      const button = segments.current.children[selected];
      if (button instanceof HTMLButtonElement) button.focus({ preventScroll: true });
    }
  }

  function toggleExpanded() {
    setPlaying(false);
    setExpanded(!expanded);
  }

  if (!current) return null;
  const running = visible && !suspended && playing;
  const upcoming = running && !saveData ? (index + 1) % projects.length : -1;
  return (
    <section
      className={styles.showcase}
      ref={root}
      aria-label={label}
      aria-roledescription={multiple ? "carousel" : undefined}
      data-expanded={expanded}
      data-running={running}
      style={{ "--accent": current.media.accent ?? "#45f5ee" } as CSSProperties}
      onKeyDown={event => {
        if (event.key === "Escape" && expanded) toggleExpanded();
        if (segments.current?.contains(event.target as Node) && (event.key === "Home" || event.key === "End")) {
          event.preventDefault();
          choose(event.key === "Home" ? 0 : projects.length - 1);
        }
        if (multiple && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
          event.preventDefault();
          choose(index + (event.key === "ArrowLeft" ? -1 : 1));
        }
      }}
    >
      <div
        className={styles.stage}
        onTouchStart={event => {
          const touch = event.touches[0];
          start.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchEnd={event => {
          if (!multiple || !start.current) return;
          const touch = event.changedTouches[0];
          const dx = touch.clientX - start.current.x;
          const dy = touch.clientY - start.current.y;
          start.current = null;
          if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) choose(index + (dx < 0 ? 1 : -1));
        }}
      >
        <div className={styles.slides} aria-live={playing ? "off" : "polite"}>
          {projects.map((project, i) => {
            const info = project.media;
            const title = project.name;
            return (
              <article key={project.id} className={styles.slide} inert={i !== index} aria-hidden={i !== index}>
                {/* Keep all summaries in the shared grid for stable sizing. Overlapping
                    hidden slides would otherwise fetch every cover together. */}
                {(i === index || i === upcoming) && (
                  <Cover project={project}>
                    {info.video && i === index && visible && !suspended && (
                      <Preview src={versionedAssetPath(info.video)} playing={previewPlaying} onChange={setPreviewPlaying} />
                    )}
                  </Cover>
                )}
                <div className={styles.summary}>
                  <div className={styles.label}>
                    <span>{project.label}{" ·\u00a0"}<time dateTime={project.start}>{project.start}</time></span>
                  </div>
                  <h3 data-long={title.length >= 18}>
                    <a href={project.path} className="hover:text-cyan">{title}</a>
                  </h3>
                  {project.description}
                  {project.actions(() => setPlaying(false))}
                </div>
              </article>
            );
          })}
        </div>
        <button type="button" className={styles.zoom} aria-expanded={expanded}
          aria-label={expanded ? "Restore project summary" : "Enlarge project image"} onClick={toggleExpanded}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d={expanded ? "M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6" : "M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"} />
          </svg>
        </button>
      </div>
      {multiple && (
        <div className={styles.bar}>
          <div className={styles.counter}>
            <span>{String(index + 1).padStart(2, "0")}</span> / {String(projects.length).padStart(2, "0")}
          </div>
          <div ref={segments} className={styles.segments} role="group" aria-label="Jump to project"
            onFocus={() => setPlaying(false)}>
            {projects.map((project, i) => {
              const name = project.name;
              return (
                <button key={project.id} type="button" aria-label={name}
                  tabIndex={i === index ? 0 : -1} aria-pressed={i === index} onClick={() => choose(i)}>
                  <span className={styles.track}>
                    {i === index && playing && (
                      <span className={styles.progress} onAnimationEnd={() => setIndex((i + 1) % projects.length)} />
                    )}
                  </span>
                  <span className={styles.tooltip} aria-hidden="true">{name}</span>
                </button>
              );
            })}
          </div>
          <div className={styles.transport}>
            <button type="button" aria-label="Previous project" onClick={() => choose(index - 1)}>‹</button>
            <button type="button" aria-label={playing ? "Pause slideshow" : "Play slideshow"} onClick={() => setPlaying(!playing)}>
              <PlaybackIcon playing={playing} />
            </button>
            <button type="button" aria-label="Next project" onClick={() => choose(index + 1)}>›</button>
          </div>
        </div>
      )}
    </section>
  );
}
