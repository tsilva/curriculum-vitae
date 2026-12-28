"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { versionedAssetPath } from "@/lib/cache-token";
import { ProjectPreview } from "./ProjectPreview";
import styles from "./Projects.module.css";

interface WorkSample {
  id: string;
  title: string;
  image?: string;
  video?: string;
  summary: string;
}

export function ExperienceFilmstrip({ employerId, samples }: { employerId: string; samples: WorkSample[] }) {
  const captionId = useId();
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState<"auto" | "manual" | null>(null);

  function select(index: number, explicit = false) {
    setSelected(index);
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const auto = !connection?.saveData && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPlaying(explicit ? "manual" : auto ? "auto" : null);
  }

  return (
    <div className="mt-5">
      <div className={`grid gap-2 sm:gap-4 ${samples.length === 2 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-3"}`}>
        {samples.map((sample, index) => {
          const active = selected === index;
          const manual = active && playing === "manual";
          return (
            <article
              key={sample.id}
              aria-label={sample.title}
              className="relative min-w-0"
              onPointerEnter={event => { if (event.pointerType === "mouse") select(index); }}
              onPointerLeave={event => { if (event.pointerType === "mouse" && !manual) setPlaying(null); }}
              onFocus={event => { if (event.target.matches("a:focus-visible")) select(index); }}
              onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPlaying(null); }}
            >
              <div className={`${styles.art} min-h-12 border transition-colors ${active ? "border-cyan" : "border-[#35485d]"}`}>
                <Image src={versionedAssetPath(sample.image ?? "/project-cards/placeholder.svg")} alt="" fill />
                {active && playing && sample.video && (
                  <ProjectPreview src={sample.video} fallback={`/showcase/preview-${sample.id}.webp`}
                    onEnded={manual ? () => setPlaying(null) : undefined} />
                )}
                {sample.video && (
                  <button type="button" aria-label={`${manual ? "Stop" : "Play"} animation for ${sample.title}`}
                    onClick={() => manual ? setPlaying(null) : select(index, true)}
                    className="absolute z-10 right-0 bottom-0 hidden max-sm:grid any-pointer-coarse:grid motion-reduce:grid place-items-center size-11 cursor-pointer">
                    <span className="grid place-items-center size-7 border border-cyan/60 bg-[#071420]/90 text-cyan text-xs" aria-hidden="true">{manual ? "■" : "▶"}</span>
                  </button>
                )}
              </div>
              <a href={`#projects/${employerId}/${sample.id}`} aria-describedby={`${captionId}-${sample.id}`}
                className={`block pt-2 cv-label wrap-anywhere after:absolute after:inset-0 hover:underline ${active ? "text-cyan" : "text-[#d6e5f6]"}`}>
                {sample.title}
              </a>
            </article>
          );
        })}
      </div>
      {samples.map((sample, index) => (
        <p key={sample.id} id={`${captionId}-${sample.id}`} hidden={index !== selected}
          className="mt-2 border-l-2 border-[#ff5279] pl-3 cv-copy text-[#d8e1eb]">
          {sample.summary}
        </p>
      ))}
    </div>
  );
}
