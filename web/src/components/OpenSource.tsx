"use client";

import { publicGithubRepos as repos, repositoryEntry, repositoryTour } from "@/lib/oss-showcase";
import type { GridSelection } from "./CardGrid";
import { LibraryGrid, LibraryHeader, useLibrary } from "./Library";
import { RepoStory } from "./RepoStory";
import styles from "./Projects.module.css";

const entries = repos.map(repositoryEntry);
const slides = repositoryTour(entries, true);

export function OpenSource(selection: GridSelection) {
  const reader = useLibrary({
    ...selection, kind: "repository", entries, slides,
  });
  const { section, current, closeStory } = reader;
  const repo = repos[current];

  return (
    <section id="opensource" ref={section} className={styles.library} onKeyDown={event => {
      if (event.key === "Escape" && !event.defaultPrevented && !document.fullscreenElement && repo) closeStory();
    }}>
      <LibraryHeader reader={reader} />
      <p className="sr-only" role="status">{repos.length} repositories</p>
      <LibraryGrid reader={reader}>
        {repo && <RepoStory key={repo.id} repo={repo} entry={entries[current]} onClose={closeStory} />}
      </LibraryGrid>
    </section>
  );
}
