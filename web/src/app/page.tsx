import { relatedSites } from "@/lib/oss-showcase";
import { cvData } from "@/lib/cv-data";
import { Hero } from "@/components/Hero";
import { Footer } from "@/components/Footer";
import { Experience } from "@/components/Experience";
import { LazySections } from "@/components/LazySections";
import { ScrollRevealProvider } from "@/components/ScrollRevealProvider";

export default function Home() {
  return (
    <>
      <LazySections>
        <Hero tldr={cvData.tldr} />
        <ScrollRevealProvider>
          <Experience employers={cvData.employers} />
        </ScrollRevealProvider>
        <aside aria-label="RELATED_SITES" className="sr-only">
          <h2>RELATED_SITES</h2>
          <ul>
            {relatedSites.map((repo) => (
              <li key={repo.id}>
                <a href={repo.homepageUrl ?? undefined}>{repo.name}</a>
              </li>
            ))}
          </ul>
        </aside>
        {/* Native fragment targets work before the library loads and on repeated clicks. */}
        {cvData.employers.filter(employer => employer.projectIds.length).flatMap(employer => {
          const anchor = `projects/${employer.id}`;
          return [anchor, ...(employer.featuredProjects ?? []).map(id => `${anchor}/${id}`)].map(id => (
            <span key={id} id={id} aria-hidden="true" className="block h-0" />
          ));
        })}
      </LazySections>
      <Footer />
    </>
  );
}
