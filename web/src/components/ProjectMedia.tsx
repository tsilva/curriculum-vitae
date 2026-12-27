import { CaretLeftIcon } from "@phosphor-icons/react/dist/ssr/CaretLeft";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { DemoPlayer } from "./DemoPlayer";
import Image from "next/image";
import { useRef, useState } from "react";
import { versionedAssetPath } from "@/lib/cache-token";
import type { Presentation } from "@/lib/project-showcase";
import type { Project } from "@/types/cv";

interface ProjectMediaProps {
  title: string;
  immersive?: boolean;
  gallery?: Project["gallery"];
  presentation?: Presentation;
  onGallery?: (button: HTMLButtonElement) => void;
}

export function ProjectMedia({ title, gallery = [], presentation, onGallery, immersive }: ProjectMediaProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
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
    setPlaying(false);
    setIndex((index + direction + count) % count);
  }

  if (immersive) {
    return (
      <div role="group" aria-label={`${title} media`}
        className="relative aspect-[18/11] bg-black border-b border-[#47617a]"
        onKeyDown={event => {
          if (event.altKey || event.metaKey || event.ctrlKey || document.fullscreenElement) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            step(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}>
        {video ? (
          <DemoPlayer key={video} src={video} poster={cover} label={label} />
        ) : cover && (
          <a href={cover} target="_blank" rel="noopener noreferrer" aria-label={`Full size ${label}`}>
            <Image key={cover} src={cover} alt={label} fill unoptimized className="object-contain" />
          </a>
        )}
        {count > 1 && (
          <>
            <span aria-live="polite" aria-atomic="true"
              className="absolute left-2 top-2 sm:left-4 sm:top-4 bg-black/70 px-2 py-1 font-mono text-xs sm:text-sm text-white">
              {String(index + 1).padStart(2, "0")} / {count}
            </span>
            {[-1, 1].map(direction => (
              <button key={direction} type="button" aria-label={`${direction < 0 ? "Previous" : "Next"} media for ${title}`}
                onClick={() => step(direction)}
                className={`absolute top-1/2 -translate-y-1/2 grid place-items-center size-11 bg-base/80 border border-cyan/70 text-cyan hover:bg-base cursor-pointer ${direction < 0 ? "left-1" : "right-1"}`}>
                {direction < 0 ? <CaretLeftIcon aria-hidden="true" size={22} /> : <CaretRightIcon aria-hidden="true" size={22} />}
              </button>
            ))}
          </>
        )}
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
