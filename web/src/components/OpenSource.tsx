"use client";

import { ShareWork } from "./ShareWork";
import { publicGithubRepos as repos, repositoryLibrary } from "@/lib/oss-showcase";
import type { GridSelection } from "./CardGrid";
import { LibraryGrid, LibraryHeader, useLibrary } from "./Library";
import { RepoStory } from "./RepoStory";
import styles from "./Projects.module.css";

const entries = repositoryLibrary(repos);

export function OpenSource(selection: GridSelection) {
  const reader = useLibrary({
    ...selection, kind: "repository", entries,
  });
  const { section, current, closeStory } = reader;
  const entry = entries[current];

  return (
    <section id="opensource" ref={section} className={styles.library} onKeyDown={event => {
      if (event.key === "Escape" && !event.defaultPrevented && !document.fullscreenElement && entry) closeStory();
    }}>
      <LibraryHeader reader={reader} />
      <p className="sr-only" role="status">{entries.length} repositories</p>
      <LibraryGrid reader={reader}>
        {entry && <RepoStory key={entry.id} entry={entry} onClose={closeStory}>
          {entry.repo && <ShareWork path={`/oss/${entry.id}/`} />}
        </RepoStory>}
      </LibraryGrid>
    </section>
  );
}
