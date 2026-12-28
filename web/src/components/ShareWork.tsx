"use client";

import { useState } from "react";

export function ShareWork({ path, standalone = false }: { path: string; standalone?: boolean }) {
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");

  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 items-center font-mono text-sm text-cyan">
      {(!standalone || status === "manual") && <a href={path} className="hover:underline py-2" target="_blank" rel="noopener noreferrer">Permalink ↗</a>}
      <button type="button" onClick={copy} className="cursor-pointer hover:underline py-2" aria-live="polite">
        {status === "copied" ? "Link copied ✓" : "Copy link"}
      </button>
      {status === "manual" && <span role="status" className="text-cool-white">Copy the permalink above.</span>}
    </div>
  );
}
