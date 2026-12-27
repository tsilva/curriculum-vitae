"use client";

import { useMemo, useState } from "react";
import { featuredRepositories, orderRepositories, publicGithubRepos as repos, type RepositoryOrder } from "@/lib/oss-showcase";
import { RepositoryShowcase } from "./ProjectShowcase";
import { RepoCard } from "./RepoCard";
import { CardCell, gridClass, useCardGrid, type GridSelection } from "./CardGrid";
import { FilterBar } from "./FilterBar";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";

const featured = featuredRepositories(repos);

export function OpenSource(selection: GridSelection) {
  const { grid, toolbar, selectedId, select, reset } = useCardGrid(selection);
  const [order, setOrder] = useState<RepositoryOrder>("curated");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);

  const languages = useMemo(() => {
    const langMap: Record<string, number> = {};
    for (const repo of repos) {
      if (repo.language) {
        langMap[repo.language] = (langMap[repo.language] || 0) + 1;
      }
    }
    return Object.entries(langMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, []);

  const filteredRepos = useMemo(() => {
    const sorted = order === "curated" ? repos : orderRepositories(repos, order);
    if (selectedLanguages.length === 0) return sorted;
    return sorted.filter((repo) =>
      selectedLanguages.some((lang) => repo.language === lang)
    );
  }, [order, selectedLanguages]);

  const { visible, remaining, loadMoreRef } = useInfiniteScroll(filteredRepos, [selectedLanguages, order]);

  const handleLanguageSelect = (lang: string | null) => {
    reset();
    if (lang === null) {
      setSelectedLanguages([]);
    } else {
      setSelectedLanguages((prev) =>
        prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
      );
    }
  };

  return (
    <section id="opensource" className="max-w-6xl mx-auto px-6 py-20">
      <h2 className="font-[family-name:var(--font-display)] text-[clamp(16px,5.9vw,30px)] md:text-4xl font-bold text-cyan mb-10 reveal neon-glow-cyan">
        <span className="text-magenta">&gt;</span> OPEN_SOURCE
      </h2>

      {featured.length > 0 && <RepositoryShowcase repositories={featured} suspended={false} />}

      <FilterBar
        barRef={toolbar}
        technologies={languages}
        selected={selectedLanguages}
        onSelect={handleLanguageSelect}
        sort={
          <label className="ml-auto flex items-center gap-2 max-sm:basis-full max-sm:justify-between font-[family-name:var(--font-mono)] text-xs text-steel-dim">
            <span className="sm:max-lg:hidden">Sort by</span>
            <select
              aria-label="Sort open source repositories"
              className="border border-cyan/25 bg-surface text-cool-white cursor-pointer px-2 h-[30px]"
              value={order}
              onChange={event => { reset(); setOrder(event.target.value as RepositoryOrder); }}
            >
              <option value="curated">Curated</option>
              <option value="recent">Recently updated</option>
              <option value="stars">Most starred</option>
            </select>
          </label>
        }
      />

      <div role="status" className="mt-6 font-[family-name:var(--font-mono)] text-sm text-steel">
        <span className="text-steel-dim">{"//"}</span> Displaying {visible.length}{" "}
        of {filteredRepos.length} {selectedLanguages.length > 0 ? "matching repositories" : "repositories"}
        {selectedLanguages.length > 0 && (
          <span className="text-cyan ml-2">
            ({repos.length} total)
          </span>
        )}
        {remaining > 0 && (
          <span className="text-steel-dim ml-2">
            — {remaining} more below
          </span>
        )}
      </div>

      <div className={`${gridClass} mt-8`} ref={grid}>
        {visible.map((repo, index) => (
          <CardCell key={repo.id} id={repo.id} index={index} expanded={selectedId === repo.id}>
            <RepoCard repo={repo} expanded={selectedId === repo.id} onSelect={select} />
          </CardCell>
        ))}
      </div>

      {remaining > 0 && (
        <div ref={loadMoreRef} className="mt-8 py-8 text-center">
          <div className="font-[family-name:var(--font-mono)] text-sm text-steel-dim animate-pulse">
            <span className="text-cyan">...</span> Loading more repositories <span className="text-cyan">...</span>
          </div>
        </div>
      )}
    </section>
  );
}
