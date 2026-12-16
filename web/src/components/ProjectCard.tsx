import Image from "next/image";
import { useRef } from "react";
import { versionedAssetPath } from "@/lib/cache-token";
import type { Project } from "@/types/cv";
import { overrides } from "@/lib/project-showcase";

interface ProjectCardProps {
  project: Project;
  onClick: () => void;
}

export function ProjectCard({ project, onClick }: ProjectCardProps) {
  const info = overrides[project.id];
  const summary = info?.card?.summary ?? info?.summary ?? project.tldr;
  const clip = useRef<HTMLVideoElement>(null);

  function playBanner(explicit = false) {
    const video = clip.current;
    if (!video || !info?.card?.video || !video.paused) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!explicit && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || connection?.saveData)) return;
    // Keep the poster visible if the browser blocks playback or the clip fails.
    if (!video.src) video.src = versionedAssetPath(info.card.video);
    void video.play().catch(() => { video.style.opacity = "0"; });
  }

  return (
    <article
      className="card-glow bg-gradient-to-br from-[#132233] to-[#101926] border border-[#263f54] p-5 w-full h-full transition-colors hover:border-cyan/70 focus-within:border-cyan group flex flex-col relative"
      onPointerEnter={event => { if (event.pointerType === "mouse") playBanner(); }}
      onFocus={event => { if (event.target.matches(":focus-visible")) playBanner(); }}
    >
      <div className="relative -mx-5 -mt-5 mb-4 aspect-[119/47] bg-[#0b1626]">
        <Image
          src={versionedAssetPath(info?.card?.image ?? "/project-cards/placeholder.svg")}
          alt=""
          fill
          className="object-cover"
        />
        {info?.card?.video && (
          <>
            <video
              ref={clip}
              muted
              playsInline
              preload="none"
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-0"
              onPlaying={event => { event.currentTarget.style.opacity = "1"; }}
              onEnded={event => { event.currentTarget.style.opacity = "0"; }}
              onError={event => { event.currentTarget.style.opacity = "0"; }}
            />
            <button
              type="button"
              aria-label={`Play animation for ${project.title}`}
              onClick={() => playBanner(true)}
              className="absolute z-10 right-0 bottom-0 hidden pointer-coarse:grid motion-reduce:grid place-items-center size-11 cursor-pointer"
            >
              <span className="grid place-items-center size-7 border border-cyan/60 bg-[#071420]/90 text-cyan text-xs" aria-hidden="true">▶</span>
            </button>
          </>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-3 mb-3">
        <h3 className="font-[family-name:var(--font-display)] text-[17px] font-semibold text-cool-white group-hover:text-cyan [overflow-wrap:anywhere]">
          {info?.card?.name ?? info?.name ?? project.title}
        </h3>
        <time className="shrink-0 font-[family-name:var(--font-mono)] text-xs text-steel-dim">
          {project.start}
        </time>
      </div>
      <p className="text-[15px] leading-[1.52] text-[#bdcfe1] font-sans text-balance mb-4">
        {summary}
      </p>
      <button
        type="button"
        onClick={onClick}
        aria-label={`Open details for ${project.title}`}
        aria-haspopup="dialog"
        className="mt-auto flex items-center gap-2 cursor-pointer text-xs font-[family-name:var(--font-mono)] text-cyan after:absolute after:inset-0"
      >
        Details <span aria-hidden="true">→</span>
      </button>
    </article>
  );
}
