"use client";

import { useEffect, useRef, useState } from "react";
import { DeferredMatrixRain } from "./DeferredMatrixRain";
import styles from "./Hero.module.css";

export function HeroHud() {
  const frame = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(false);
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

  return (
    <>
      <DeferredMatrixRain running={running} />
      <div className={styles.frame} ref={frame} data-running={running}>
        <span className={styles.record} aria-hidden="true">REC <i>●</i></span>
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
