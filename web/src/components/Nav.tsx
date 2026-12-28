"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const sections = [
  { id: "hero", label: "TOP" },
  { id: "experience", label: "EXPERIENCE", mobileLabel: "EXP" },
  { id: "projects", label: "PROJECTS", mobileLabel: "PROJ" },
  { id: "opensource", label: "OSS" },
  { id: "education", label: "TRAINING", mobileLabel: "EDU" },
];

export function Nav({ onRequestPortfolio }: { onRequestPortfolio: () => void }) {
  const [active, setActive] = useState("hero");
  const cancelNavigationRef = useRef<(() => void) | null>(null);

  const scrollToSection = useCallback((id: string, initial = false) => {
    cancelNavigationRef.current?.();
    if (id === "projects" || id === "opensource" || id === "education") onRequestPortfolio();
    if (!initial) window.history.replaceState(null, "", `#${id}`);

    let pending: MutationObserver | undefined;
    let frame = 0;
    let startedAt: number | null = null;
    let stableSince: number | null = null;
    let lastDestination: number | null = null;
    let deadline: number | null = null;
    const reduceMotion = initial || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const interruptEvents = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

    const cancel = () => {
      pending?.disconnect();
      window.cancelAnimationFrame(frame);
      interruptEvents.forEach((event) => window.removeEventListener(event, cancel));
      cancelNavigationRef.current = null;
    };
    cancelNavigationRef.current = cancel;
    interruptEvents.forEach((event) => window.addEventListener(event, cancel, { passive: true }));

    const alignSection = (now: number) => {
      deadline ??= now + 4000;
      if (now >= deadline) {
        cancel();
        return;
      }

      const el = document.getElementById(id);
      if (el) {
        if (startedAt === null) {
          startedAt = now;
          el.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "start" });
        }

        // Lazy sections and appended cards can move the target during a jump.
        // Let the initial animation run, then align until its position settles.
        if (reduceMotion || now - startedAt >= 500) {
          const destination = Math.max(0, Math.min(
            window.scrollY + el.getBoundingClientRect().top,
            document.documentElement.scrollHeight - window.innerHeight,
          ));
          if (lastDestination === null || Math.abs(destination - lastDestination) > 2) {
            stableSince = now;
            lastDestination = destination;
          }
          if (Math.abs(window.scrollY - destination) > 2) {
            window.scrollTo({ top: destination, behavior: "instant" });
            stableSince = now;
          } else if (stableSince !== null && now - stableSince >= 250) {
            cancel();
            return;
          }
        }
      }

      frame = window.requestAnimationFrame(alignSection);
    };

    // A cold deep link may need to wait for the portfolio chunk. Start the
    // alignment window only once the destination exists.
    const start = () => {
      if (!document.getElementById(id)) return;
      pending?.disconnect();
      frame = window.requestAnimationFrame(alignSection);
    };
    if (!document.getElementById(id)) {
      pending = new MutationObserver(start);
      pending.observe(document.querySelector("main")!, { childList: true, subtree: true });
    }
    start();
  }, [onRequestPortfolio]);

  useEffect(() => {
    const followFragment = (event?: HashChangeEvent) => {
      const id = window.location.hash.slice(1);
      // The inline reader restores the exact card position when returning to the grid.
      if (id === "opensource" && event && new URL(event.oldURL).hash.startsWith("#repo-")) return;
      if (id === "opensource" || id === "education") scrollToSection(id, true);
      // Keep the filter and heading visible while a deep-linked reader mounts.
      else if (!event && id.startsWith("projects/")) scrollToSection("projects", true);
      else if (id === "projects" || id.startsWith("projects/") || id.startsWith("project-") || id.startsWith("repo-")) onRequestPortfolio();
    };
    followFragment();
    window.addEventListener("hashchange", followFragment);
    return () => {
      window.removeEventListener("hashchange", followFragment);
      cancelNavigationRef.current?.();
    };
  }, [scrollToSection, onRequestPortfolio]);

  useEffect(() => {
    let frame = 0;

    const updateActive = () => {
      frame = 0;
      const marker = window.innerHeight * 0.45;
      let current = sections[0].id;

      for (const section of sections) {
        const el = document.getElementById(section.id);
        if (el && el.getBoundingClientRect().top <= marker) {
          current = section.id;
        }
      }

      // The final section can be too short to reach the viewport marker.
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        const lastSection = [...sections].reverse().find(({ id }) => document.getElementById(id));
        if (lastSection) current = lastSection.id;
      }

      setActive(current);
    };

    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateActive);
    };

    const main = document.querySelector("main");
    const observer = new ResizeObserver(scheduleUpdate);
    if (main) observer.observe(main);

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    scheduleUpdate();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      {/* Desktop: right-side diamonds - hidden when in hero */}
      <nav aria-label="Section navigation" className={`fixed right-4 top-1/2 -translate-y-1/2 z-40 hidden 2xl:flex flex-col gap-3 transition-opacity duration-500 ${active === 'hero' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        {sections.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            aria-current={active === section.id ? "page" : undefined}
            tabIndex={active === "hero" ? -1 : undefined}
            onClick={section.id === "projects" ? undefined : (event) => {
              event.preventDefault();
              scrollToSection(section.id);
            }}
            className="group flex items-center gap-3 justify-end"
            title={section.label}
          >
            <span className="font-[family-name:var(--font-mono)] text-xs text-cyan/60 transition-all">
              {section.label}
            </span>
            <span
              className={`w-2.5 h-2.5 rotate-45 border transition-all ${
                active === section.id
                  ? "bg-cyan border-cyan scale-125 shadow-[0_0_8px_rgba(0,230,230,0.5)]"
                  : "border-steel/40 group-hover:border-cyan"
              }`}
            />
          </a>
        ))}
      </nav>

      {/* Mobile: bottom bar */}
      <nav aria-label="Section navigation" className={`fixed bottom-0 left-0 right-0 z-40 2xl:hidden bg-base-light/95 backdrop-blur border-t border-cyan/20 shadow-[0_-2px_15px_rgba(0,230,230,0.1)] ${active === "hero" ? "md:hidden" : ""}`}>
        <div className="flex justify-around py-3 px-2">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              aria-current={active === section.id ? "page" : undefined}
              onClick={section.id === "projects" ? undefined : (event) => {
                event.preventDefault();
                scrollToSection(section.id);
              }}
              className={`font-[family-name:var(--font-mono)] text-xs px-2 py-1.5 rounded transition-colors ${
                active === section.id
                  ? "text-cyan"
                  : "text-steel hover:text-cool-white"
              }`}
            >
              {section.mobileLabel ?? section.label}
            </a>
          ))}
        </div>
      </nav>
    </>
  );
}
