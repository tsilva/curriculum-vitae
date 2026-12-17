import { relatedSites } from "@/lib/oss-showcase";
import { cvData } from "@/lib/cv-data";
import { CareerIntro, Hero } from "@/components/Hero";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { Backstory } from "@/components/Backstory";
import { Experience } from "@/components/Experience";
import { LazySections } from "@/components/LazySections";
import { ScrollRevealProvider } from "@/components/ScrollRevealProvider";

export default function Home() {
  return (
    <>
      <ScrollRevealProvider>
        <Nav />
        <main>
          <Hero />
          <CareerIntro />
          <Backstory tldr={cvData.tldr} />
          <Experience employers={cvData.employers} />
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
          <LazySections />
        </main>
        <Footer />
      </ScrollRevealProvider>
    </>
  );
}
