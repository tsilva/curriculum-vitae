"use client";

import { useState } from "react";
import { ScrollRevealProvider } from "./ScrollRevealProvider";
import { Projects } from "./Projects";
import { OpenSource } from "./OpenSource";
import { Education } from "./Education";

export default function Portfolio() {
  const [active, setActive] = useState<{ library: "projects" | "oss"; id: string } | null>(null);

  return (
    <ScrollRevealProvider>
      <Projects
        selectedId={active?.library === "projects" ? active.id : null}
        setSelectedId={id => setActive(id ? { library: "projects", id } : null)}
      />
      <OpenSource
        selectedId={active?.library === "oss" ? active.id : null}
        setSelectedId={id => {
          if (id && location.hash.startsWith("#project-")) window.history.replaceState(null, "", "#opensource");
          setActive(id ? { library: "oss", id } : null);
        }}
      />
      <Education />
    </ScrollRevealProvider>
  );
}
