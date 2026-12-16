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
  const label = info?.label?.split(" · ").pop() ?? project.start;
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
      <div className="flex items-baseline flex-wrap justify-between gap-2 mb-3">
        <h3 className="font-[family-name:var(--font-display)] text-[17px] font-semibold text-cool-white group-hover:text-cyan [overflow-wrap:anywhere]">
          {info?.name ?? project.title}
        </h3>
        <span className="font-[family-name:var(--font-mono)] text-xs text-steel-dim">
          {label}
        </span>
      </div>
      <div className="text-[15px] leading-[1.52] text-[#bdcfe1] font-sans mb-4 [&_a]:relative [&_a]:z-10 [&_a]:text-cyan [&_a]:hover:underline">
        {info?.summary ? <p>{info.summary}</p> : <p dangerouslySetInnerHTML={{ __html: project.tldr }} />}
      </div>
      <div className="flex items-center gap-3 mt-auto justify-between">
        <button
          type="button"
          onClick={onClick}
          aria-label={`Open details for ${project.title}`}
          className="flex flex-1 items-center justify-between cursor-pointer text-xs font-[family-name:var(--font-mono)] text-cyan after:absolute after:inset-0"
        >
          Details <span aria-hidden="true">↗</span>
        </button>
        <div className="flex gap-2 relative">
          {project.links.length > 0 && project.links.slice(0, 3).map((link) => {
          // Skip Google Photos links if we have local gallery (shown in modal instead)
          if (project.gallery && project.gallery.length > 0 && /photos\.(app\.goo\.gl|google\.com)/.test(link.url)) {
            return null;
          }
          // SVG icons matching Hero component style
          const getIcon = (url: string, label: string) => {
            if (url.includes('github.com')) {
              // GitHub icon
              return (
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              );
            }
            if (/photos\.(app\.goo\.gl|google\.com)/.test(url) || label.toLowerCase().includes('gallery')) {
              // Skip gallery icons - shown in modal instead
              return null;
            }
            if (label.toLowerCase().includes('demo')) {
              // Demo/Gamepad icon
              return (
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
                </svg>
              );
            }
            // Default external link icon
            return (
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                <path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.11 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z" />
              </svg>
            );
          };
          
          const icon = getIcon(link.url, link.label);
          if (!icon) return null;
          
          return (
          <a
            key={link.url}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${link.label} for ${project.title}`}
            className="group/link relative text-steel hover:text-cyan transition-colors p-1.5 hover:shadow-[0_0_10px_rgba(0,230,230,0.15)]"
          >
            {icon}
            {/* Tooltip */}
            <span className="absolute -top-9 right-0 bg-base-light border border-cyan/30 px-2 py-1 rounded-sm text-sm font-[family-name:var(--font-mono)] text-cyan whitespace-nowrap opacity-0 group-hover/link:opacity-100 transition-opacity pointer-events-none z-10">
              {link.label}
            </span>
          </a>
          );
        })}
        </div>
      </div>
    </article>
  );
}
