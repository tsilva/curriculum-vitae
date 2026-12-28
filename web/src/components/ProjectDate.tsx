import styles from "./ProjectDate.module.css";

export function ProjectDate({ year }: { year: string }) {
  return <time className={styles.year} dateTime={year}>{year}</time>;
}
