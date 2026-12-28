"use client";

import { useEffect, useRef, useState } from "react";
import { DeferredMatrixRain } from "./DeferredMatrixRain";
import styles from "./Hero.module.css";

const frames = [
  { ice: "CLEAN", stock: "FULL", hp: "███████░" },
  { ice: "SCANNING", stock: "98%", hp: "████████" },
  { ice: "VERIFIED", stock: "NOMINAL", hp: "██████░░" },
  { ice: "CLEAN", stock: "FULL", hp: "███████░" },
];
const build = process.env.GIT_COMMIT_HASH;

export function HeroHud() {
  const frame = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState(0);
  const running = active && !paused;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const update = () => setActive(visible && !document.hidden && !motion.matches);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(frame.current!);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setPhase((i) => (i + 1) % frames.length), 3500);
    return () => window.clearInterval(timer);
  }, [running]);

  const { ice, stock, hp } = frames[phase];
  return (
    <>
      <DeferredMatrixRain running={running} />
      <div className={styles.frame} ref={frame} data-running={running}>
        <div className={styles.optics} aria-hidden="true">KIROSHI OPTICS MK.4</div>
        <div className={styles.network} aria-hidden="true">
          <span>AFFIL: <em>CORPO</em></span>
          <span>NET: <em>{build && build !== "dev" ? build.toUpperCase() : "LINKED"}</em></span>
          <span>ICE: <b>{ice}</b></span>
        </div>
        <div className={styles.health} aria-hidden="true">
          <span>STK: <em>{stock}</em></span>
          <span>HP: <em>{hp}</em></span>
        </div>
        <div className={styles.ticks} aria-hidden="true" />
        <div className={styles.arrows} aria-hidden="true"><span>▼</span><span>▼</span></div>
        <div className={styles.signal}>
          <span aria-hidden="true">SIG ■■■■■■□ 98.2%</span>
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? "Resume HUD animations" : "Pause HUD animations"}
          >
            {paused ? "▶" : "Ⅱ"}
          </button>
        </div>
      </div>
    </>
  );
}
