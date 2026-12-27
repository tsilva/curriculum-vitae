import Image from "next/image";
import { useRef, useState } from "react";
import { versionedAssetPath } from "@/lib/cache-token";
import type { Presentation } from "@/lib/project-showcase";
import type { Project } from "@/types/cv";

interface ProjectMediaProps {
  project: Project;
  presentation?: Presentation;
  onGallery: (button: HTMLButtonElement) => void;
}

export function ProjectMedia({ project, presentation, onGallery }: ProjectMediaProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  const gallery = project.gallery ?? [];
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
  const label = media ? `${project.title} media ${index + 1 - Number(hasDemo)}` : `${project.title} demo`;

  function step(direction: number) {
    setPlaying(false);
    setIndex((index + direction + count) % count);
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
      <div className="flex items-center px-1 sm:px-3 text-xs font-mono text-steel-dim min-h-11">
        <span aria-live="polite" className="tabular-nums">
          {media ? `${media.type === "video" ? "Video" : "Image"} ${index + 1 - Number(hasDemo)}/${gallery.length}` : "Demo"}
        </span>
        {gallery.length > 0 && (
          <button type="button" className="ml-auto px-1 min-h-11 text-cyan cursor-pointer hover:underline"
            onClick={event => { player.current?.pause(); onGallery(event.currentTarget); }} aria-haspopup="dialog"
            aria-label={`Open ${project.title} gallery`}>Gallery ({gallery.length})</button>
        )}
        {count > 1 && [-1, 1].map(direction => (
          <button key={direction} type="button" className="text-xl text-cyan hover:bg-cyan/10 cursor-pointer size-11"
            aria-label={`${direction < 0 ? "Previous" : "Next"} media for ${project.title}`}
            onClick={() => step(direction)}>{direction < 0 ? "←" : "→"}</button>
        ))}
      </div>
    </div>
  );
}
