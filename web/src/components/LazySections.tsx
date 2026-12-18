"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Nav } from "./Nav";

function Placeholder() {
  return <div id="projects" aria-busy="true" className="min-h-screen animate-pulse bg-surface/50" />;
}

// Mount the three sections together so an earlier section can't shift a later
// fragment target while its code is still downloading.
const Portfolio = dynamic(() => import("./Portfolio"), {
  ssr: false,
  loading: Placeholder,
});

export function LazySections({ children }: { children: ReactNode }) {
  const [requested, setRequested] = useState(false);
  const boundary = useRef<HTMLDivElement>(null);
  const request = useCallback(() => setRequested(true), []);

  useEffect(() => {
    if (requested) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) request();
    }, { rootMargin: "1200px 0px" });
    observer.observe(boundary.current!);
    return () => observer.disconnect();
  }, [requested, request]);

  return (
    <>
      <Nav onRequestPortfolio={request} />
      <main>
        {children}
        <div ref={boundary}>
          {requested ? <Portfolio /> : <Placeholder />}
        </div>
      </main>
    </>
  );
}
