import { useEffect, useRef, useState } from "react";
import { ArrowsOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowsOut";
import { ArrowsInIcon } from "@phosphor-icons/react/dist/ssr/ArrowsIn";
import { PauseIcon } from "@phosphor-icons/react/dist/ssr/Pause";
import { PlayIcon } from "@phosphor-icons/react/dist/ssr/Play";
import { SpeakerHighIcon } from "@phosphor-icons/react/dist/ssr/SpeakerHigh";
import { SpeakerSlashIcon } from "@phosphor-icons/react/dist/ssr/SpeakerSlash";

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export function DemoPlayer({ src, label, poster }: { src: string; label: string; poster?: string }) {
  const player = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  function toggle() {
    const video = player.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => setPlaying(false));
    else video.pause();
  }

  async function maximize() {
    const video = player.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!video) return;
    try {
      if (fullscreen) await document.exitFullscreen();
      else if (document.fullscreenEnabled) await frame.current?.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      else window.open(src, "_blank", "noopener,noreferrer");
    } catch {
      video.controls = true;
    }
  }

  if (failed) return (
    <a className="absolute inset-0 grid place-items-center text-cyan" href={src} target="_blank" rel="noopener noreferrer">
      Open video ↗
    </a>
  );

  return (
    <div ref={frame} className="absolute inset-0 bg-black text-white">
      <video ref={player} src={src} aria-label={label} autoPlay muted={muted} playsInline poster={poster}
        className="size-full object-contain cursor-pointer" onClick={toggle}
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
        onTimeUpdate={event => setElapsed(Math.floor(event.currentTarget.currentTime))}
        onDurationChange={event => setDuration(event.currentTarget.duration)}
        onVolumeChange={event => setMuted(event.currentTarget.muted)} />
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 px-1 pb-1 sm:px-3 sm:pb-2 bg-gradient-to-t from-black/90 to-transparent text-xs sm:text-sm tabular-nums [&_button]:grid [&_button]:size-11 [&_button]:place-items-center [&_button]:cursor-pointer [&_button:hover]:text-cyan">
        <button type="button" aria-label={playing ? "Pause video" : "Play video"} onClick={toggle}>
          {playing ? <PauseIcon aria-hidden="true" size={21} weight="fill" /> : <PlayIcon aria-hidden="true" size={21} weight="fill" />}
        </button>
        {duration > 0 && Number.isFinite(duration) && <span>{clock(elapsed)} / {clock(duration)}</span>}
        <button type="button" className="ml-auto" aria-label={muted ? "Unmute video" : "Mute video"}
          onClick={() => setMuted(!muted)}>
          {muted ? <SpeakerSlashIcon aria-hidden="true" size={22} /> : <SpeakerHighIcon aria-hidden="true" size={22} />}
        </button>
        <button type="button" aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"} onClick={maximize}>
          {fullscreen ? <ArrowsInIcon aria-hidden="true" size={22} /> : <ArrowsOutIcon aria-hidden="true" size={22} />}
        </button>
      </div>
    </div>
  );
}
