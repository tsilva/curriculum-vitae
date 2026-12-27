import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import { versionedAssetPath } from "@/lib/cache-token";
import { ExpandButton } from "./CardGrid";
import { ProjectPreview } from "./ProjectPreview";
import type { Project } from "@/types/cv";
import { overrides } from "@/lib/project-showcase";
import { ProjectDate } from "./ProjectDate";

interface ProjectCardProps {
  project: Project;
  children?: ReactNode;
  onClick: () => void;
}

export function ProjectCard({ project, children, onClick }: ProjectCardProps) {
  const expanded = !!children;
  const info = overrides[project.id];
  if (project.id === "crystal-clash") {
    return (
      <DemoCard project={project} onClick={onClick}>
        {children}
      </DemoCard>
    );
  }
  const summary = info?.card?.summary ?? info?.summary ?? project.tldr;

  return (
    <ProjectPreview
      expanded={expanded}
      title={project.title}
      card={info?.card}
      className={`card-glow bg-gradient-to-br from-[#132233] to-[#101926] border p-5 w-full h-full transition-colors focus-within:border-cyan group flex flex-col relative ${expanded ? "border-cyan shadow-[0_0_26px_#00e6e614]" : "border-[#263f54] hover:border-cyan/70"}`}
      mediaClassName="relative -mx-5 -mt-5 mb-4 aspect-[119/47] bg-[#0b1626]"
    >
      {children ?? (
        <>
          <div className="mb-2"><ProjectDate year={project.start} /></div>
          <h3 className="mb-3 font-[family-name:var(--font-display)] text-[17px] font-semibold text-cool-white group-hover:text-cyan [overflow-wrap:anywhere]">
            {info?.card?.name ?? info?.name ?? project.title}
          </h3>
          <p className="text-[15px] leading-[1.52] text-[#bdcfe1] font-sans text-balance mb-4">
            {summary}
          </p>
          <ExpandButton title={project.title} onClick={onClick} className="mt-auto" />
        </>
      )}
    </ProjectPreview>
  );
}

function DemoCard({ project, children, onClick }: ProjectCardProps) {
  const expanded = !!children;
  const hoverTimer = useRef<number | undefined>(undefined);

  function cancelHover() {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = undefined;
  }

  useEffect(() => cancelHover, [expanded]);

  return (
    <article aria-label={project.title} data-expanded={expanded}
      onPointerEnter={event => {
        if (expanded || event.pointerType !== "mouse" || event.buttons !== 0) return;
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
        if (connection?.saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const card = event.currentTarget;
        cancelHover();
        hoverTimer.current = window.setTimeout(() => {
          if (!document.hidden && card.matches(":hover")) onClick();
        }, 1000);
      }}
      onPointerLeave={cancelHover}
      onPointerCancel={cancelHover}
      onPointerDown={cancelHover}
      className={`card-glow relative flex flex-col h-full bg-[#081421] border focus-within:border-cyan ${expanded ? "border-cyan" : "border-[#263f54] hover:border-cyan/70"}`}>
      {children ?? (
        <>
          <div className="relative aspect-[18/11] bg-black">
            <Image src={versionedAssetPath("/showcase/crystal-clash-poster.webp")} alt="" fill
              className="object-cover [image-rendering:pixelated]" />
          </div>
          <div className="flex flex-1 items-center justify-between flex-wrap gap-2 px-5 py-4">
            <ProjectDate year={project.start} />
            <h3 className="font-[family-name:var(--font-display)] font-semibold text-[17px]">{project.title}</h3>
            <button type="button" data-expand aria-expanded={false} aria-label={`Open details for ${project.title}`}
              onClick={onClick} className="absolute inset-0 w-full cursor-pointer" />
          </div>
        </>
      )}
    </article>
  );
}
