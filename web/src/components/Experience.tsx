import { Recommendations } from "./Recommendations";
import type { Employer } from "@/types/cv";
import { TimelineItem } from "./TimelineItem";

// Parse start date from duration string (e.g., "Sep 2016 - May 2024" -> Date)
function parseStartDate(duration: string): Date {
  const startPart = duration.split(" - ")[0].split(" · ")[0];
  
  // Check if it has a month (contains a space)
  if (startPart.includes(" ")) {
    return new Date(startPart);
  }
  
  // Just a year - assume January for sorting purposes
  return new Date(`${startPart}-01-01`);
}

// Sort employers by start date (descending - most recent first)
interface ExperienceProps {
  employers: Employer[];
}

export function Experience({ employers }: ExperienceProps) {
  const sortedEmployers = [...employers].sort((a, b) => {
    const dateA = parseStartDate(a.duration);
    const dateB = parseStartDate(b.duration);
    return dateB.getTime() - dateA.getTime();
  });

  return (
    <section id="experience" aria-labelledby="experience-title" className="max-w-5xl mx-auto px-5 sm:px-8 pt-8 pb-16">
      <h2 id="experience-title" className="cv-heading">
        <span aria-hidden="true">&gt;</span> EXPERIENCE_LOG
      </h2>

      <div className="relative pl-6 sm:pl-10 divide-y divide-[#374958] before:absolute before:left-[6px] before:inset-y-2 before:w-px before:bg-linear-to-b before:from-[#7792a5] before:to-[#334257]">
        {sortedEmployers.map((employer) => (
          <TimelineItem key={employer.id} employer={employer} />
        ))}
      </div>
      <Recommendations />
    </section>
  );
}
