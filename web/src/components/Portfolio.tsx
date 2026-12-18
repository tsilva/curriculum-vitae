import { ScrollRevealProvider } from "./ScrollRevealProvider";
import { Projects } from "./Projects";
import { OpenSource } from "./OpenSource";
import { Education } from "./Education";

export default function Portfolio() {
  return (
    <ScrollRevealProvider>
      <Projects />
      <OpenSource />
      <Education />
    </ScrollRevealProvider>
  );
}
