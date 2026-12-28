"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { versionedAssetPath } from "@/lib/cache-token";
import styles from "./Projects.module.css";

interface PreviewProps {
  src: string;
  fallback?: string;
  leaving?: boolean;
  onEnded?: () => void;
}

export function ProjectPreview({ src, fallback, leaving = false, onEnded }: PreviewProps) {
  const player = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = player.current;
    if (!video || leaving) return;
    let active = true;
    const timeout = window.setTimeout(() => {
      if (video.paused || video.currentTime === 0) setFailed(true);
    }, 1100);
    video.defaultMuted = video.muted = true;
    void video.play().catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      window.clearTimeout(timeout);
      video.pause();
    };
  }, [failed, leaving]);

  if (failed) {
    if (!fallback) return null;
    return <Image fill unoptimized alt="" className={styles.fallback} data-leaving={leaving}
      onLoad={event => { event.currentTarget.dataset.ready = "true"; }}
      src={versionedAssetPath(fallback)} />;
  }
  return <video ref={player} src={versionedAssetPath(src)} data-leaving={leaving} muted playsInline loop={!onEnded} onEnded={onEnded} aria-hidden="true"
    onError={() => setFailed(true)} onPlaying={event => { event.currentTarget.dataset.ready = "true"; }} />;
}
