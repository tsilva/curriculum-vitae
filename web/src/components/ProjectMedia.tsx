import { CaretLeftIcon } from "@phosphor-icons/react/dist/ssr/CaretLeft";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import styles from "./Projects.module.css";
import Image from "next/image";
import { useRef, useState } from "react";
import { versionedAssetPath } from "@/lib/cache-token";
import type { Presentation } from "@/lib/project-showcase";
import type { Project } from "@/types/cv";

export interface DemoTour {
  advance: (video: HTMLVideoElement) => void;
  stop: () => void;
}

interface ProjectMediaProps {
  title: string;
  tour?: DemoTour;
  immersive?: boolean;
  gallery?: Project["gallery"];
  presentation?: Presentation;
  onGallery?: (button: HTMLButtonElement) => void;
}

export function ProjectMedia({ title, gallery = [], presentation, onGallery, immersive, tour }: ProjectMediaProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  const hasDemo = !!presentation?.video;
  const count = gallery.length + Number(hasDemo);
  if (!count) return null;

  const media = gallery[index - Number(hasDemo)];
  const video = media
    ? media.type === "video" ? media.path : undefined
    : presentation?.video && versionedAssetPath(presentation.video);
  const cover = media
    ? media.type === "image" ? media.path : media.thumbnail
    : presentation?.image && versionedAssetPath(presentation.image);
  const label = media ? `${title} media ${index + 1 - Number(hasDemo)}` : `${title} demo`;

  function step(direction: number) {
    tour?.stop();
    setUnavailable(false);
    setPlaying(false);
    setIndex((index + direction + count) % count);
  }

  if (immersive) {
    return (
      <div role="group" aria-label={`${title} media`} className={styles.viewer}
        onKeyDown={event => {
          if (event.altKey || event.metaKey || event.ctrlKey || document.fullscreenElement ||
              event.target instanceof HTMLVideoElement || count < 2) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            step(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}>
        <div className={styles.stage}>
          {video && unavailable ? (
            <a className="absolute inset-0 grid place-items-center" href={video} target="_blank" rel="noopener noreferrer">
              Open original video ↗
            </a>
          ) : video ? (
            <video key={video} onError={() => { tour?.stop(); setUnavailable(true); }} ref={player} src={video} poster={cover} aria-label={label}
              controls playsInline muted autoPlay={!!tour || (typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)}
              onEnded={event => tour?.advance(event.currentTarget)}
              loop={!media && !tour} className="size-full object-contain" />
          ) : cover && (
            <a href={cover} target="_blank" rel="noopener noreferrer" aria-label={`Full size ${label}`}>
              <Image key={cover} src={cover} alt={label} fill unoptimized className="object-contain" />
            </a>
          )}
        </div>
        {count > 1 && <div className={styles.controls}>
          {onGallery && <button type="button" aria-label={`Open ${title} gallery`} aria-haspopup="dialog"
            onClick={event => { tour?.stop(); player.current?.pause(); onGallery(event.currentTarget); }}>Gallery</button>}
          <button type="button" aria-label={`Previous media for ${title}`} onClick={() => step(-1)}>
            <CaretLeftIcon aria-hidden="true" size={18} />
          </button>
          <span aria-live="polite" aria-atomic="true">
            {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <button type="button" aria-label={`Next media for ${title}`} onClick={() => step(1)}>
            <CaretRightIcon aria-hidden="true" size={18} />
          </button>
        </div>}
      </div>
    );
  }

  return (
    <div className="border border-[#2b4056] bg-[#080e18]">
      <div className="relative aspect-video bg-black">
        {video && playing ? (
          <video ref={player} className="size-full" src={video} aria-label={label} autoFocus controls playsInline autoPlay>
            <a href={video}>Open video</a>
          </video>
        ) : (
          <>
            {cover && <Image src={cover} unoptimized fill className="object-contain"
              alt={media ? label : presentation?.alt ?? label} />}
            {video ? (
              <button type="button" aria-label={`Play ${label}`} onClick={() => setPlaying(true)}
                className="absolute inset-0 grid place-items-center cursor-pointer group/play">
                <span aria-hidden="true" className="grid place-items-center size-12 pl-1 rounded-full bg-[#071420]/90 text-cyan border border-cyan group-hover/play:bg-cyan group-hover/play:text-base transition-colors">▶</span>
              </button>
            ) : (
              <a href={cover} target="_blank" rel="noopener noreferrer" aria-label={`Full size ${label}`}
                className="absolute inset-0 flex justify-end items-end p-2 group/zoom">
                <span aria-hidden="true" className="grid place-items-center size-8 bg-base/85 text-cyan group-hover/zoom:bg-base">↗</span>
              </a>
            )}
          </>
        )}
      </div>
      <div className="flex items-center justify-between gap-1 flex-wrap px-1 text-[11px] font-mono text-steel-dim min-h-11">
        <span aria-live="polite" className="tabular-nums">
          {media ? `${media.type === "video" ? "Video" : "Image"} ${index + 1 - Number(hasDemo)}/${gallery.length}` : "Demo"}
        </span>
        {gallery.length > 0 && onGallery && (
          <button type="button" className="px-1 min-h-11 text-cyan cursor-pointer hover:underline"
            onClick={event => { player.current?.pause(); onGallery(event.currentTarget); }} aria-haspopup="dialog"
            aria-label={`Open ${title} gallery`}>Gallery ({gallery.length})</button>
        )}
        {count > 1 && [-1, 1].map(direction => (
          <button key={direction} type="button" className="text-xl text-cyan hover:bg-cyan/10 cursor-pointer w-8 h-11"
            aria-label={`${direction < 0 ? "Previous" : "Next"} media for ${title}`}
            onClick={() => step(direction)}>{direction < 0 ? "←" : "→"}</button>
        ))}
      </div>
    </div>
  );
}
