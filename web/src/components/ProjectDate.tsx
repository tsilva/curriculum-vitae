import styles from "./ProjectDate.module.css";

const AGENTIC_AGE_START = 2026;

export function ProjectEraBadge({ year }: { year: string }) {
  const agentic = Number(year) >= AGENTIC_AGE_START;

  return (
    <span className={styles.badge} data-agentic={agentic}>
      {agentic ? "Post-Agentic Age" : "Pre-Agentic Age"}
    </span>
  );
}

export function ProjectDate({ year }: { year: string }) {
  return (
    <span className={styles.date}>
      <time className={styles.year} dateTime={year}>{year}</time>
      <ProjectEraBadge year={year} />
    </span>
  );
}
