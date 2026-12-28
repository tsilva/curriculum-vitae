"use client";

import { useRef, useState, type ReactNode } from "react";
import styles from "./StoryDialog.module.css";

type Chapter = { title: string; content: ReactNode };
const number = (value: number) => String(value).padStart(2, "0");

export function StoryDialog({ chapters }: { chapters: Chapter[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reader = useRef<HTMLDivElement>(null);
  const jumpPosition = useRef<number | null>(null);
  const [current, setCurrent] = useState(0);

  function jump(index: number) {
    const area = reader.current!;
    const section = area.children[index] as HTMLElement;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start", behavior: "instant" });
    // Short chapters can share the same scroll position at the end of the story.
    jumpPosition.current = area.scrollTop;
    setCurrent(index);
  }

  function trackChapter() {
    const area = reader.current!;
    if (area.scrollTop === jumpPosition.current) return;
    jumpPosition.current = null;
    const bottom = area.scrollHeight - area.clientHeight;
    if (bottom > 0 && area.scrollTop >= bottom - 1) {
      setCurrent(chapters.length - 1);
      return;
    }
    const marker = area.getBoundingClientRect().top + Math.min(area.clientHeight * 0.22, 80);
    const index = Array.from(area.children).findLastIndex(child => child.getBoundingClientRect().top <= marker);
    setCurrent(Math.max(0, index));
  }

  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current!.showModal();
          jumpPosition.current = null;
          reader.current!.scrollTop = 0;
          setCurrent(0);
        }}
      >
        My Story <span aria-hidden="true">&gt;_</span>
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="origin-title"
        onClick={event => {
          if (event.target === event.currentTarget) dialog.current!.close();
        }}
      >
        <div className={styles.panel}>
          <header>
            <h2 id="origin-title"><span aria-hidden="true">&gt;_</span> ORIGIN_STORY.exe</h2>
            <button type="button" aria-label="Close my story" onClick={() => dialog.current!.close()}>×</button>
          </header>
          <div
            className={styles.reader}
            ref={reader}
            tabIndex={0}
            onScroll={trackChapter}
            onClick={event => {
              if (event.target instanceof Element && event.target.closest('a[href^="#employer-"]')) {
                dialog.current!.close();
              }
            }}
          >
            {chapters.map(({ title, content }, i) => (
              <section key={title} tabIndex={-1} aria-labelledby={title}>
                <h3 id={title}><span>{number(i)}</span> {title}</h3>
                {content}
              </section>
            ))}
          </div>
          <footer>
            <span>{number(current)} / {number(chapters.length - 1)}</span>
            <nav aria-label="Story chapters">
              {chapters.map(({ title }, i) => (
                <button
                  type="button"
                  key={title}
                  title={title.replaceAll("_", " ")}
                  aria-label={i === 0 ? "Go to prologue" : `Go to chapter ${i}: ${title.replaceAll("_", " ")}`}
                  aria-current={current === i ? "step" : undefined}
                  data-read={i <= current}
                  onClick={() => jump(i)}
                />
              ))}
            </nav>
            <span className={styles.hint}><kbd>ESC</kbd> to close</span>
          </footer>
        </div>
      </dialog>
    </>
  );
}
