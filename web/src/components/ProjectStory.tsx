import type { ReactNode } from "react";
import type { Project } from "@/types/cv";
import { overrides } from "@/lib/project-showcase";
import { versionedAssetPath } from "@/lib/cache-token";
import { ProjectDate } from "./ProjectDate";
import { ProjectMedia } from "./ProjectMedia";

interface ProjectStoryProps {
  project: Project;
  onGallery: (button: HTMLButtonElement) => void;
  onJump: (id: string) => void;
  onClose: () => void;
  children?: ReactNode;
}

export function ProjectStory({ project, onGallery, onJump, onClose, children }: ProjectStoryProps) {
  const links = project.links.filter(link => !project.gallery?.length ||
    !(/gallery/i.test(link.label) || /photos\.(app\.goo\.gl|google\.com)/.test(link.url)));
  const facts = [
    ["Role", project.role],
    ["Team", project.team],
    ["Location", project.location],
    ["Platform", project.platforms],
  ];

  return (
    <section
      id={`story-${project.id}`}
      aria-label={`${project.title} details`}
      tabIndex={-1}
      onKeyDown={event => {
        if (event.key === "Escape" && !event.defaultPrevented) onClose();
      }}
      className="col-span-full bg-[#101926] border border-[#325368] border-t-2 border-t-cyan focus:outline-none p-4 sm:p-6 [overflow-wrap:anywhere]"
    >
      <div className="motion-safe:animate-[fade-in-up_200ms_ease-out]">
        <header className="flex items-start gap-3 justify-between mb-5">
          <div>
            <div className="flex flex-wrap gap-x-3 gap-y-2 items-center text-xs font-mono text-steel-dim">
              <ProjectDate year={project.start} />
              {project.client}
            </div>
            <h3 className="font-[family-name:var(--font-display)] font-bold text-xl sm:text-2xl text-cool-white mt-2">
              {project.title}
            </h3>
          </div>
          <button type="button" onClick={onClose} aria-label={`Close ${project.title} details`}
            className="inline-flex items-center gap-2 min-h-11 px-3 border border-cyan/30 hover:bg-cyan/10 text-cyan font-mono text-sm cursor-pointer">
            <span className="hidden sm:inline">Close</span><span className="text-xl" aria-hidden="true">×</span>
          </button>
        </header>
        <div className="grid items-start gap-5 md:gap-8 md:grid-cols-[38%_minmax(0,1fr)]">
          <div className="min-w-0 space-y-4">
            <ProjectMedia project={project} presentation={overrides[project.id]} onGallery={onGallery} />
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[13px] leading-relaxed">
              {facts.map(([label, value]) => value && (
                <div className="contents" key={label}>
                  <dt className="text-steel-dim">{label}</dt>
                  <dd className="font-sans text-[#c4d4e5]">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <div className="font-sans text-[16px] leading-[1.65] text-[#cbd9e8] space-y-3 [&_a]:text-cyan [&_a]:underline [&_a]:underline-offset-4">
              {project.narrative.split("\n\n").map((paragraph, index) => (
                <p key={index} onClick={event => {
                  const link = (event.target as Element).closest<HTMLAnchorElement>("a[data-project]");
                  if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                    event.preventDefault();
                    onJump(link.dataset.project!);
                  }
                }} dangerouslySetInnerHTML={{ __html: paragraph.replace(
                  /\[([^\]]+)\]\(#-([a-z0-9-]+)\)/g, '<a data-project="$2" href="#project-$2">$1</a>'
                ) }} />
              ))}
            </div>
            {project.technologies.length > 0 && (
              <ul aria-label="Technologies" className="mt-5 flex flex-wrap gap-1.5 font-mono text-xs text-[#99d6d9]">
                {project.technologies.map(tech => (
                  <li key={tech} className="bg-[#122b37] border border-[#254555] px-2 py-1">{tech}</li>
                ))}
              </ul>
            )}
            {links.length > 0 && (
              <div className="mt-4 border-t border-cyan/15 pt-2 flex flex-wrap gap-x-5 font-mono text-sm">
                {links.map(link => (
                  <a key={link.url} href={link.url.startsWith("/showcase/") ? versionedAssetPath(link.url) : link.url}
                    target="_blank" rel="noopener noreferrer" className="py-2 text-cyan hover:underline">
                    {link.label} {link.suffix} <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            )}
            {children}
          </div>
        </div>
        <button type="button" onClick={onClose}
          className="mt-4 min-h-11 w-full text-sm text-cyan font-mono border-t border-cyan/20 cursor-pointer md:hidden">
          Hide details ↑
        </button>
      </div>
    </section>
  );
}
