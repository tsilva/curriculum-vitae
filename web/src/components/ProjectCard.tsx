import { ProjectPreview } from "./ProjectPreview";
import type { Project } from "@/types/cv";
import { overrides } from "@/lib/project-showcase";
import { ProjectDate } from "./ProjectDate";

interface ProjectCardProps {
  project: Project;
  onClick: () => void;
}

export function ProjectCard({ project, onClick }: ProjectCardProps) {
  const info = overrides[project.id];
  const summary = info?.card?.summary ?? info?.summary ?? project.tldr;

  return (
    <ProjectPreview
      title={project.title}
      card={info?.card}
      className="card-glow bg-gradient-to-br from-[#132233] to-[#101926] border border-[#263f54] p-5 w-full h-full transition-colors hover:border-cyan/70 focus-within:border-cyan group flex flex-col relative"
      mediaClassName="relative -mx-5 -mt-5 mb-4 aspect-[119/47] bg-[#0b1626]"
    >
      <div className="mb-2"><ProjectDate year={project.start} /></div>
      <h3 className="mb-3 font-[family-name:var(--font-display)] text-[17px] font-semibold text-cool-white group-hover:text-cyan [overflow-wrap:anywhere]">
        {info?.card?.name ?? info?.name ?? project.title}
      </h3>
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
    </ProjectPreview>
  );
}
