"use client";

import { useRef, useState, type ReactNode } from "react";
import styles from "./StoryDialog.module.css";

type Chapter = { title: string; content: ReactNode };
const number = (value: number) => String(value).padStart(2, "0");

export function StoryDialog({ chapters }: { chapters: Chapter[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reader = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  function jump(index: number) {
    const section = reader.current!.children[index] as HTMLElement;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start", behavior: "instant" });
    setCurrent(index);
  }

  function trackChapter() {
    const area = reader.current!;
    const bottom = area.scrollHeight - area.clientHeight;
    if (bottom > 0 && area.scrollTop >= bottom - 1) {
      setCurrent(chapters.length - 1);
      return;
    }
    const marker = area.getBoundingClientRect().top + area.clientHeight * 0.22;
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
          reader.current!.scrollTop = 0;
          setCurrent(0);
        }}
      >
        <span aria-hidden="true">&gt;</span> <u>My story <span aria-hidden="true">↗</span></u>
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
                <h3 id={title}><span>{number(i + 1)}</span> {title}</h3>
                {content}
              </section>
            ))}
          </div>
          <footer>
            <span>{number(current + 1)} / {number(chapters.length)}</span>
            <nav aria-label="Story chapters">
              {chapters.map(({ title }, i) => (
                <button
                  type="button"
                  key={title}
                  title={title.replaceAll("_", " ")}
                  aria-label={`Go to chapter ${i + 1}: ${title.replaceAll("_", " ")}`}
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
