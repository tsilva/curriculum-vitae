"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { versionedAssetPath } from "@/lib/cache-token";
import type { Presentation } from "@/lib/project-showcase";

interface ProjectPreviewProps {
  title: string;
  expanded?: boolean;
  card: Presentation["card"];
  className: string;
  mediaClassName: string;
  children: ReactNode;
  onSelect?: () => void;
}

export function ProjectPreview({ title, expanded, card, className, mediaClassName, children, onSelect }: ProjectPreviewProps) {
  const clip = useRef<HTMLVideoElement>(null);

  function play(explicit = false) {
    if (expanded && !explicit) return;
    onSelect?.();
    const video = clip.current;
    if (!video || !card?.video || !video.paused) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!explicit && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || connection?.saveData)) return;
    if (!video.src) video.src = versionedAssetPath(card.video);
    void video.play().catch(() => { if (video.paused) video.style.opacity = "0"; });
  }

  function reset() {
    const video = clip.current;
    if (!video?.src) return;
    video.pause();
    video.currentTime = 0;
    video.style.opacity = "0";
  }

  return (
    <article
      aria-label={title}
      data-expanded={expanded}
      className={className}
      onPointerEnter={event => { if (event.pointerType === "mouse") play(); }}
      onPointerLeave={event => { if (event.pointerType === "mouse") reset(); }}
      onFocus={event => { if (event.target.matches(":focus-visible")) play(); }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) reset(); }}
    >
      <div className={mediaClassName}>
        <Image src={versionedAssetPath(card?.image ?? "/project-cards/placeholder.svg")} alt="" fill className="object-cover [image-rendering:pixelated]" />
        {card?.video && (
          <>
            <video
              key={String(expanded)}
              ref={clip}
              muted
              playsInline
              preload="none"
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover [image-rendering:pixelated] opacity-0"
              onPlaying={event => { if (!event.currentTarget.paused) event.currentTarget.style.opacity = "1"; }}
              onEnded={reset}
              onError={event => { event.currentTarget.style.opacity = "0"; }}
            />
            <button
              type="button"
              aria-label={`Play animation for ${title}`}
              onClick={() => play(true)}
              className="absolute z-10 right-0 bottom-0 hidden max-sm:grid any-pointer-coarse:grid motion-reduce:grid place-items-center size-11 cursor-pointer"
            >
              <span className="grid place-items-center size-7 border border-cyan/60 bg-[#071420]/90 text-cyan text-xs" aria-hidden="true">▶</span>
            </button>
          </>
        )}
      </div>
      {children}
    </article>
  );
}
