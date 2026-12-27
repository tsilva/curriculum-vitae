"use client";

import { useCallback, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import styles from "./CardGrid.module.css";

export const gridClass = styles.grid;

export function CardCell({ id, index, expanded, children }: {
  id: string;
  index: number;
  expanded: boolean;
  children: ReactNode;
}) {
  const cell = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = cell.current;
    if (!expanded || !root) return;
    const story = root.querySelector<HTMLElement>("[data-long-story]");
    if (!story) return;

    // Pack more neighbors alongside a long story without constraining its height.
    // A compact row includes a 119:47 banner, text, controls and the grid gap.
    const measure = () => {
      const row = (root.clientWidth - 18) / 2 * 47 / 119 + 214;
      const span = Math.max(2, Math.round((story.offsetHeight + 18) / row));
      root.style.setProperty("--story-rows", String(span));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(story);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--story-rows");
    };
  }, [expanded]);

  // Reserve the original row before dense placement packs neighbors into the gaps.
  const position = expanded ? {
    "--tablet-row": Math.floor(index / 2) + 1,
    "--desktop-row": Math.floor(index / 3) + 1,
    "--desktop-column": index % 3 === 0 ? 1 : 2,
  } as CSSProperties : undefined;
  return (
    <div ref={cell} data-card={id} className={expanded ? `${styles.cell} ${styles.expanded}` : styles.cell} style={position}>
      {children}
    </div>
  );
}

function positions(grid: HTMLElement) {
  return new Map(Array.from(grid.children, cell => [cell, cell.getBoundingClientRect()] as const));
}

function animateReflow(grid: HTMLElement, before: ReturnType<typeof positions>) {
  for (const [cell, end] of positions(grid)) {
    const start = before.get(cell);
    if (!start || !end.width || !end.height || end.bottom < 0 || end.top > innerHeight) continue;
    const dx = start.left - end.left;
    const dy = start.top - end.top;
    if (Math.abs(dy) > innerHeight || (!dx && !dy && start.width === end.width && start.height === end.height)) continue;
    cell.animate([
      { transform: `translate(${dx}px,${dy}px) scale(${start.width / end.width},${start.height / end.height})` },
      { transform: "none" },
    ], { duration: 340, easing: "cubic-bezier(.22,.75,.22,1)" });
  }
}

export interface GridSelection {
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
}

export function useCardGrid({ selectedId, setSelectedId }: GridSelection) {
  const toolbar = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const pending = useRef<{ id: string; before: ReturnType<typeof positions> } | null>(null);

  const reveal = useCallback((id: string, expanded: boolean, previousTop?: number) => {
    const cell = Array.from(grid.current?.children ?? []).find(item => item.getAttribute("data-card") === id);
    if (!cell) return;
    const focus = cell.querySelector<HTMLElement>(expanded ? "[data-details]" : "[data-expand]");
    focus?.focus({ preventScroll: true });
    const inset = (toolbar.current?.offsetHeight ?? 0) + 16;
    const box = cell.getBoundingClientRect();
    const available = innerHeight - box.height - 76;
    const top = previousTop !== undefined && previousTop < innerHeight ? previousTop : inset;
    const target = Math.max(inset, Math.min(top, available));
    window.scrollBy({ top: box.top - target, behavior: "instant" });
  }, []);

  function select(id: string | null) {
    if (id === selectedId) {
      if (id) reveal(id, true);
      return;
    }
    const root = grid.current;
    const target = id ?? selectedId;
    if (root && target) {
      pending.current = { id: target, before: positions(root) };
      // A second selection can interrupt an earlier animation.
      for (const cell of root.children) cell.getAnimations().forEach(animation => animation.cancel());
    }
    setSelectedId(id);
  }

  useLayoutEffect(() => {
    const change = pending.current;
    pending.current = null;
    const root = grid.current;
    if (!change || !root) return;
    const original = Array.from(change.before).find(([cell]) => cell.getAttribute("data-card") === change.id);
    reveal(change.id, !!selectedId, original?.[1].top);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) animateReflow(root, change.before);
  }, [selectedId, reveal]);

  function reset() {
    pending.current = null;
    if (selectedId) setSelectedId(null);
  }

  return { grid, toolbar, selectedId, select, reset };
}

export function ExpandButton({ title, onClick, className }: {
  title: string;
  onClick: () => void;
  className: string;
}) {
  return (
    <button type="button" onClick={onClick} data-expand
      aria-label={`Open details for ${title}`}
      aria-expanded={false}
      className={`${className} flex items-center gap-2 cursor-pointer text-xs font-mono text-cyan after:absolute after:inset-0`}>
      View details
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M9 2h5v5M14 2 9 7M7 14H2V9m0 5 5-5" />
      </svg>
    </button>
  );
}

export function CardDetails({ title, onClose, children, longStory }: {
  longStory?: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <section
      data-details
      data-long-story={longStory || undefined}
      aria-label={`${title} details`}
      tabIndex={-1}
      onKeyDown={event => {
        if (event.key === "Escape" && !event.defaultPrevented && !document.fullscreenElement) onClose();
      }}
      className="focus:outline-none [overflow-wrap:anywhere]"
    >
      <button type="button" onClick={onClose} aria-expanded="true" aria-label={`Close ${title} details`}
        className="absolute z-10 top-2 right-2 sm:top-4 sm:right-4 flex items-center justify-center gap-2 min-h-11 min-w-11 px-3 border border-cyan/50 bg-base/95 hover:border-cyan text-cool-white font-mono text-xs cursor-pointer">
        {!longStory && <span className="hidden sm:inline">Collapse</span>}<span className="text-xl text-cyan" aria-hidden="true">×</span>
      </button>
      <div className="motion-safe:animate-[fade-in-up_200ms_ease-out_120ms_backwards]">{children}</div>
      <button type="button" onClick={onClose}
        className="mt-4 min-h-11 w-full text-sm text-cyan font-mono border-t border-cyan/20 cursor-pointer md:hidden">
        Collapse ↑
      </button>
    </section>
  );
}
