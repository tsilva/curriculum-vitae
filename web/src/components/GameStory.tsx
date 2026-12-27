import type { ReactNode } from "react";
import { AppleLogoIcon } from "@phosphor-icons/react/dist/ssr/AppleLogo";
import { GlobeIcon } from "@phosphor-icons/react/dist/ssr/Globe";
import { PuzzlePieceIcon } from "@phosphor-icons/react/dist/ssr/PuzzlePiece";
import { HardDrivesIcon } from "@phosphor-icons/react/dist/ssr/HardDrives";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { overrides } from "@/lib/project-showcase";
import type { Project } from "@/types/cv";
import { CardDetails } from "./CardGrid";
import { ProjectEraBadge } from "./ProjectDate";
import { ProjectMedia } from "./ProjectMedia";

const labelStyle = "mb-1 text-[13px] sm:text-sm uppercase font-mono text-cyan";

function DetailList({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <dt className={labelStyle}>{label}</dt>
      <dd>
        <ul aria-label={label} className="space-y-1.5">
          {items.map(item => {
            const Icon = item === "Web" ? GlobeIcon : item.startsWith("iOS") ? AppleLogoIcon
              : item.includes("block-based") ? PuzzlePieceIcon
              : item.includes("virtual machine") ? HardDrivesIcon : null;
            return (
              <li key={item} className="flex items-start gap-2.5">
                {Icon && <Icon aria-hidden="true" size={21} weight={Icon === AppleLogoIcon ? "fill" : "regular"}
                  className="mt-0.5 shrink-0 text-cyan" />}
                {item}
              </li>
            );
          })}
        </ul>
      </dd>
    </div>
  );
}

export function GameStory({ project, onClose, children }: {
  project: Project;
  onClose: () => void;
  children?: ReactNode;
}) {
  const info = overrides[project.id];
  const facts = [
    ["Year", project.start], ["Role", project.role],
    ["Company", project.client], ["Location", project.location?.replace(/\s*🌍$/, "")],
  ];
  const links = [...project.links].sort((a, b) => Number(a.label === "Gallery") - Number(b.label === "Gallery"));
  return (
    <CardDetails title={project.title} onClose={onClose} longStory>
      <ProjectMedia title={project.title} gallery={project.gallery} presentation={info} immersive />
      <div className="px-5 pt-4 pb-6 sm:px-8 sm:pb-9 font-sans text-cool-white">
        <div className="flex items-center justify-between gap-2 font-mono text-sm sm:text-[16px] [&_span]:border-cyan/50 [&_span]:bg-transparent [&_span]:text-cool-white sm:[&_span]:text-[13px]">
          <time dateTime={project.start}>{project.start}</time>
          <ProjectEraBadge year={project.start} />
        </div>
        <h3 className="mt-5 mb-4 font-[family-name:var(--font-display)] font-bold text-[clamp(23px,4vw,40px)] leading-tight">
          {project.title}
        </h3>
        <div className="space-y-5 text-[16px] sm:text-[20px] leading-[1.45]">
          {project.narrative.split("\n\n").map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </div>
        <dl className="mt-7 py-6 border-y border-[#47617a] grid gap-5 sm:grid-cols-[2fr_3fr] text-[16px] sm:text-[17px] leading-snug">
          {facts.map(([key, value]) => value && (
            <div key={key}>
              <dt className={labelStyle}>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <DetailList label="Platforms" items={project.platforms?.split(" / ") ?? []} />
          <DetailList label="Technologies" items={info.detailTechnologies ?? project.technologies} />
        </dl>
        {links.length > 0 && (
          <nav aria-label={`${project.title} links`} className="mt-5">
            <h4 className={labelStyle}>Links</h4>
            <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3">
              {links.map(link => (
                <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 border border-cyan px-3 sm:px-5 min-h-11 sm:text-lg font-mono text-cyan hover:bg-cyan/10">
                  {link.label} {link.suffix}<ArrowUpRightIcon size={18} aria-hidden="true" />
                </a>
              ))}
            </div>
          </nav>
        )}
        {children}
      </div>
    </CardDetails>
  );
}
