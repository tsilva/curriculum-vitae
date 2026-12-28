import { cvData } from "@/lib/cv-data";
import { overrides } from "@/lib/project-showcase";
import type { Employer } from "@/types/cv";
import { ExperienceFilmstrip } from "./ExperienceFilmstrip";

const projects = new Map(cvData.projects_db.map(project => [project.id, project]));

function sampleFor(id: string) {
  const project = projects.get(id);
  if (!project) throw new Error("Missing timeline project " + id);
  const info = overrides[id];
  return {
    id,
    title: info?.name ?? project.title,
    image: info?.card?.image ?? info?.image,
    video: info?.video,
    summary: info?.card?.summary ?? info?.summary ?? project.tldr,
  };
}

export function TimelineItem({ employer }: { employer: Employer }) {
  const [summary, ...outcomes] = employer.highlights ?? [employer.description];
  const featured = employer.featuredProjects ?? [];
  if (featured.some(id => !employer.projectIds.includes(id))) {
    throw new Error("Unlisted featured project for " + employer.id);
  }
  const samples = featured.map(sampleFor);
  const dates = employer.duration.split(" · ")[0].replace(" - ", " – ");
  const role = employer.role.replace(" (Full-time)", "");
  const location = employer.location.replace(/ [🌍🏢]/gu, "");

  return (
    <article id={`employer-${employer.id}`} className="reveal relative scroll-mt-12 py-7 sm:py-8 before:absolute before:top-9 sm:before:top-[42px] before:-left-6 sm:before:-left-10 before:size-[13px] before:rotate-45 before:border-[3px] before:border-[#ff2454] first:before:border-cyan before:bg-base">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="cv-title text-cool-white">
          {employer.url ? (
            <a href={employer.url} target="_blank" rel="noopener noreferrer" className="hover:text-cyan">
              {employer.name}
            </a>
          ) : employer.name}
        </h3>
        <span className="cv-meta text-[#bacfe0]">{dates}</span>
      </header>
      <p className="mt-1 cv-label text-[#bdd0e2]">
        <span className="font-semibold text-cyan">{role}</span>
        <span className="block sm:inline"><span className="hidden sm:inline"> · </span>{location}</span>
      </p>
      <p className="mt-2 cv-copy text-[#d8e1eb]">
        {featured.length ? summary : [summary, ...outcomes].join(" ")}
      </p>
      {samples.length > 0 && <>
        <ExperienceFilmstrip employerId={employer.id} samples={samples} />
        <noscript>
          <ul className="mt-2 cv-label text-cyan">
            {samples.map(sample => <li key={sample.id}><a href={`/projects/${sample.id}/`}>{sample.title}</a></li>)}
          </ul>
        </noscript>
      </>}
      {employer.projectIds.length > 0 && (
        <div className="mt-2 flex flex-wrap items-baseline gap-x-6 cv-label text-cyan">
          <a className="py-1 underline underline-offset-4 hover:text-white" href={`#projects/${employer.id}`}>
            All {employer.projectIds.length} projects<span className="sr-only"> for {employer.name}</span> <span aria-hidden="true">↓</span>
          </a>
          {featured.length > 0 && outcomes.length > 0 && (
            <details className="flex-auto min-w-0">
              <summary className="w-fit whitespace-nowrap cursor-pointer py-1 hover:text-white">Role highlights</summary>
              <ul className="my-2 list-disc pl-5 marker:text-cyan space-y-2 cv-copy text-[#d8e1eb]">
                {outcomes.map(line => <li key={line}>{line}</li>)}
              </ul>
            </details>
          )}
        </div>
      )}
    </article>
  );
}
