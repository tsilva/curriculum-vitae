import type { ReactNode } from "react";
import { AppleLogoIcon } from "@phosphor-icons/react/dist/ssr/AppleLogo";
import { WindowsLogoIcon } from "@phosphor-icons/react/dist/ssr/WindowsLogo";
import { AndroidLogoIcon } from "@phosphor-icons/react/dist/ssr/AndroidLogo";
import { FileJsIcon } from "@phosphor-icons/react/dist/ssr/FileJs";
import { AtomIcon } from "@phosphor-icons/react/dist/ssr/Atom";
import { StackIcon } from "@phosphor-icons/react/dist/ssr/Stack";
import { DatabaseIcon } from "@phosphor-icons/react/dist/ssr/Database";
import { CodeBlockIcon } from "@phosphor-icons/react/dist/ssr/CodeBlock";
import { GlobeIcon } from "@phosphor-icons/react/dist/ssr/Globe";
import { PuzzlePieceIcon } from "@phosphor-icons/react/dist/ssr/PuzzlePiece";
import { HardDrivesIcon } from "@phosphor-icons/react/dist/ssr/HardDrives";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { ArrowUpIcon } from "@phosphor-icons/react/dist/ssr/ArrowUp";
import { XIcon } from "@phosphor-icons/react/dist/ssr/X";
import { overrides } from "@/lib/project-showcase";
import { versionedAssetPath } from "@/lib/cache-token";
import type { Project } from "@/types/cv";
import { ProjectDate } from "./ProjectDate";
import { ProjectMedia, type DemoTour } from "./ProjectMedia";
import styles from "./Projects.module.css";

function iconFor(item: string) {
  if (/iOS|iPhone|Swift|Apple|watchOS|tvOS|Objective-C/.test(item)) return AppleLogoIcon;
  if (/Windows/.test(item)) return WindowsLogoIcon;
  if (/Android/.test(item)) return AndroidLogoIcon;
  if (/^Web$|HTML|CSS/.test(item)) return GlobeIcon;
  if (/block-based/.test(item)) return PuzzlePieceIcon;
  if (/virtual machine|NGINX/.test(item)) return HardDrivesIcon;
  if (/SQL|Redis|MongoDB|Oracle/.test(item)) return DatabaseIcon;
  if (/React/.test(item)) return AtomIcon;
  if (/JavaScript|Node.js/.test(item)) return FileJsIcon;
  if (/Python|Java|PHP|Ruby|C[#+]/.test(item)) return CodeBlockIcon;
  return StackIcon;
}

function DetailList({ label, items }: { label: string; items?: string[] }) {
  if (!items?.length) return null;
  return <div>
    <dt>{label}</dt>
    <dd><ul aria-label={label}>{items.map(item => {
      const Icon = iconFor(item);
      return <li key={item}><Icon size={18} aria-hidden="true" />{item}</li>;
    })}</ul></dd>
  </div>;
}

export function ProjectStory({ project, onGallery, onJump, onClose, children, tour }: {
  project: Project;
  tour?: DemoTour;
  onGallery: (button: HTMLButtonElement) => void;
  onJump: (id: string) => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  const info = overrides[project.id];
  const summary = info?.summary ?? project.tldr;
  const technologies = info?.detailTechnologies ?? project.technologies;
  const facts = [
    ["Role", project.role], ["Company", project.client],
    ["Location", project.location?.replace(/\s*🌍$/, "")], ["Team", project.team],
  ].filter(([, value]) => value);
  const links = [...project.links];
  if (project.headingUrl && !links.some(link => link.url === project.headingUrl)) {
    links.push({ label: "Project", url: project.headingUrl });
  }
  links.sort((a, b) => Number(/gallery/i.test(a.label)) - Number(/gallery/i.test(b.label)));

  return (
    <section className={styles.story} data-details tabIndex={-1} aria-label={`${project.title} details`}>
      <ProjectMedia title={project.title} gallery={project.gallery} presentation={info} immersive onGallery={onGallery} tour={tour} />
      <div className={styles.title}>
        <h3>{info?.card?.name ?? info?.name ?? project.title}</h3>
        <ProjectDate year={project.start} />
        <button type="button" aria-label={`Close ${project.title} details`} onClick={onClose}><XIcon size={24} /></button>
      </div>
      <div className={styles.prose}>
        {summary && summary !== project.narrative && <p className={styles.lead}>{summary}</p>}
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
      {!!facts.length && <dl className={styles.facts}>
        {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>}
      {(project.platforms || technologies.length > 0) && <dl className={styles.tech}>
        <DetailList label="Platforms" items={project.platforms?.split(/\s*[,/]\s*/)} />
        <DetailList label="Technologies" items={technologies} />
      </dl>}
      {children}
      <nav className={styles.links} aria-label={`${project.title} links`}>
        {links.map(link => <a key={link.url} href={link.url.startsWith("/showcase/") ? versionedAssetPath(link.url) : link.url}
          target="_blank" rel="noopener noreferrer">{link.label} {link.suffix}<ArrowUpRightIcon aria-hidden="true" /></a>)}
        <button type="button" onClick={onClose}>Collapse <ArrowUpIcon aria-hidden="true" /></button>
      </nav>
    </section>
  );
}
