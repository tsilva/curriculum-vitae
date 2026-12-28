"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontalIcon } from "@phosphor-icons/react/dist/ssr/SlidersHorizontal";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass";
import {
  orderRepositories, publicGithubRepos as repos, repositoryEntry, repositoryTour, type RepositoryOrder,
} from "@/lib/oss-showcase";
import type { GridSelection } from "./CardGrid";
import { LibraryGrid, LibraryHeader, useLibrary } from "./Library";
import { RepoStory } from "./RepoStory";
import styles from "./Projects.module.css";

const languages = [...new Set(repos.map(repo => repo.language).filter((lang): lang is string => !!lang))]
  .map(name => ({ name, count: repos.filter(repo => repo.language === name).length }))
  .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

export function OpenSource(selection: GridSelection) {
  const [order, setOrder] = useState<RepositoryOrder>("curated");
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const isFiltered = selected.length > 0 || !!term;
  const curated = !isFiltered && order === "curated";

  const filtered = useMemo(() => {
    const sorted = order === "curated" ? repos : orderRepositories(repos, order);
    return sorted.filter(repo => {
      if (selected.length && (!repo.language || !selected.includes(repo.language))) return false;
      if (!term) return true;
      const item = repositoryEntry(repo);
      return [repo.name, repo.description, repo.language, item.media.name, item.label, item.summary, item.start]
        .join(" ").toLowerCase().includes(term);
    });
  }, [order, selected, term]);

  function clearFilters() {
    setQuery("");
    setSelected([]);
  }

  const entries = filtered.map(repositoryEntry);
  const reader = useLibrary({
    ...selection, kind: "repository", all: repos, entries, slides: repositoryTour(entries, curated),
    curated, clearFilters,
  });
  const { section, current, advanced, setAdvanced, previews, setPreviews, resetResults, jump, closeStory } = reader;
  const repo = filtered[current];

  function toggleLanguage(name: string) {
    resetResults();
    setSelected(prev => prev.includes(name) ? prev.filter(lang => lang !== name) : [...prev, name]);
  }

  function languageButton({ name, count }: typeof languages[number]) {
    return <button type="button" key={name} aria-label={`${name} [${count}]`}
      aria-pressed={selected.includes(name)} onClick={() => toggleLanguage(name)}>{name}</button>;
  }

  return (
    <section id="opensource" ref={section} className={styles.library} onKeyDown={event => {
      if (event.key !== "Escape" || event.defaultPrevented || document.fullscreenElement) return;
      if (advanced) setAdvanced(false);
      else if (repo) closeStory();
    }}>
      <LibraryHeader reader={reader} />
      <div className={styles.toolbar}>
        <div role="group" aria-label="Repository languages" className={styles.categories}>
          <button type="button" aria-pressed={!isFiltered} onClick={() => { resetResults(); clearFilters(); }}>All</button>
          {languages.slice(0, 3).map(languageButton)}
          <button type="button" aria-label="Search and filter repositories" aria-expanded={advanced}
            aria-controls="repository-filters" onClick={() => setAdvanced(!advanced)}>
            <SlidersHorizontalIcon size={24} aria-hidden="true" />
          </button>
        </div>
        <label className={styles.search}>
          <MagnifyingGlassIcon aria-hidden="true" size={20} />
          <input type="search" aria-label="Search repositories" placeholder="Find a repository" value={query}
            onChange={event => { resetResults(); setQuery(event.target.value); }} />
        </label>
      </div>
      <div id="repository-filters" className={styles.filters} hidden={!advanced}>
        <select aria-label="Sort open source repositories" value={order}
          onChange={event => { resetResults(); setOrder(event.target.value as RepositoryOrder); }}>
          <option value="curated">Curated</option>
          <option value="recent">Recently updated</option>
          <option value="stars">Most starred</option>
        </select>
        <button type="button" aria-pressed={previews} onClick={() => setPreviews(!previews)}>
          {previews ? "Disable" : "Enable"} hover previews
        </button>
        <select aria-label="Jump to repository" value="" disabled={!filtered.length} onChange={event => jump(event.target.value)}>
          <option value="" disabled>Jump to…</option>
          {filtered.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <div className={styles.moreLanguages} role="group" aria-label="More languages">
          {languages.slice(3).map(languageButton)}
        </div>
      </div>
      <div className={isFiltered ? styles.matches : "sr-only"}>
        <p role="status">Displaying {reader.cards.length} of {filtered.length} {isFiltered ? "matching repositories" : "repositories"}
          {isFiltered && <span> ({repos.length} total)</span>}
        </p>
        {selected.map(lang => <button key={lang} type="button" aria-label={`Remove ${lang} filter`}
          onClick={() => toggleLanguage(lang)}>{lang} ×</button>)}
        {isFiltered && <button type="button" onClick={() => { resetResults(); clearFilters(); }}>Reset</button>}
      </div>

      <LibraryGrid reader={reader}>
        {repo && <RepoStory key={repo.id} repo={repo} entry={entries[current]} onClose={closeStory} />}
      </LibraryGrid>
    </section>
  );
}
