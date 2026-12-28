import type { ReactNode } from "react";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { ArrowUpIcon } from "@phosphor-icons/react/dist/ssr/ArrowUp";
import { XIcon } from "@phosphor-icons/react/dist/ssr/X";
import type { GitHubRepo } from "@/types/cv";
import type { LibraryEntry } from "@/lib/library-entry";
import { normalizeHttpUrl } from "@/lib/url-utils";
import { ProjectMedia } from "./ProjectMedia";
import { ProjectDate } from "./ProjectDate";
import styles from "./Projects.module.css";

const date = new Intl.DateTimeFormat("en", {
  year: "numeric", month: "short", day: "numeric", timeZone: "UTC",
});

export function RepoStory({ repo, entry, onClose, children }: {
  repo: GitHubRepo;
  entry: LibraryEntry;
  onClose: () => void;
  children?: ReactNode;
}) {
  const homepage = normalizeHttpUrl(repo.homepageUrl);
  return (
    <section className={styles.story} data-details tabIndex={-1} aria-label={`${repo.name} details`}>
      <ProjectMedia title={repo.name} presentation={entry.media} immersive previewOnly={entry.previewOnly} />
      <div className={styles.title}>
        <h3>{entry.media.name ?? repo.name}</h3>
        <ProjectDate year={entry.start} />
        <button type="button" aria-label={`Close ${repo.name} details`} onClick={onClose}><XIcon size={24} /></button>
      </div>
      <div className={styles.prose}>
        <p className={styles.lead}>{entry.summary}</p>
        {repo.description && repo.description !== entry.summary && <p>{repo.description}</p>}
      </div>
      <dl className={styles.facts}>
        {repo.language && <div><dt>Language</dt><dd>{repo.language}</dd></div>}
        <div><dt>Stars</dt><dd>{repo.stars}</dd></div>
        <div><dt>Forks</dt><dd>{repo.forks}</dd></div>
        <div><dt>Created</dt><dd><time dateTime={repo.createdAt}>{date.format(new Date(repo.createdAt))}</time></dd></div>
        <div><dt>Updated</dt><dd><time dateTime={repo.updatedAt}>{date.format(new Date(repo.updatedAt))}</time></dd></div>
      </dl>
      {children}
      <nav className={styles.links} aria-label={`${repo.name} links`}>
        <a href={repo.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${repo.name} on GitHub`}>
          GitHub <ArrowUpRightIcon aria-hidden="true" />
        </a>
        {homepage && <a href={homepage} target="_blank" rel="noopener noreferrer" aria-label={`Open ${repo.name} website`}>
          Website <ArrowUpRightIcon aria-hidden="true" />
        </a>}
        <button type="button" onClick={onClose}>Collapse <ArrowUpIcon aria-hidden="true" /></button>
      </nav>
    </section>
  );
}
