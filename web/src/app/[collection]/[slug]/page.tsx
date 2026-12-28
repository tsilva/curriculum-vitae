import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HiringLinks } from "@/components/HiringLinks";
import { ProjectNarrative } from "@/components/ProjectNarrative";
import { ShareWork } from "@/components/ShareWork";
import { versionedAssetPath } from "@/lib/cache-token";
import { portfolioPages } from "@/lib/portfolio-pages";
import { siteUrl } from "@/lib/site-config";

type Params = { collection: string; slug: string };
type Props = { params: Promise<Params> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Array.from(portfolioPages.keys(), path => {
    const [, collection, slug] = path.split("/");
    return { collection, slug };
  });
}

function lookup({ collection, slug }: Params) {
  const path = `/${collection}/${slug}/`;
  const page = portfolioPages.get(path);
  if (!page) notFound();
  return { ...page, path };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = lookup(await params);
  const title = page.title + " | Tiago Silva";
  const url = siteUrl + page.path;
  const images = [new URL(versionedAssetPath(page.media?.image ?? "/avatar.webp"), siteUrl).href];
  return {
    title, description: page.summary, alternates: { canonical: url },
    openGraph: { title, description: page.summary, url, images },
    twitter: { card: "summary_large_image", title, description: page.summary, images },
  };
}

export default async function WorkPage({ params }: Props) {
  const { title, label, summary, media, project, links, path } = lookup(await params);
  return (
    <main className="max-w-4xl mx-auto px-6 py-8 md:py-14 text-cool-white">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan/25 pb-4 mb-10">
        <a className="font-mono text-sm text-cyan hover:underline" href={project ? "/#projects" : "/#opensource"}>
          ← Tiago Silva / {project ? "Projects" : "Open source"}
        </a>
        <HiringLinks />
      </header>
      <article className="space-y-6 [overflow-wrap:anywhere]">
        <p className="font-mono uppercase tracking-widest text-kiroshi-yellow text-sm">{label}</p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-5xl font-bold">{title}</h1>
        <p className="font-sans text-xl leading-relaxed text-[#c2d7ec]">{summary}</p>
        {media?.video && (
          <video className="w-full max-h-[58vh] bg-black border border-cyan/25" muted playsInline controls
            aria-label={media.alt ?? title} preload="none" poster={media.image && versionedAssetPath(media.image)}
            src={versionedAssetPath(media.video)} />
        )}
        {project && <>
          <p className="text-cyan font-mono text-sm">{[project.role, project.team, project.location].filter(Boolean).join(" · ")}</p>
          <div className="font-sans space-y-4 leading-relaxed text-[#d9e7f5]">
            <ProjectNarrative text={project.narrative} />
          </div>
          <p className="font-mono text-sm text-[#b8cce1]">{project.technologies.join(" · ")}</p>
        </>}
        <div className="flex flex-wrap gap-3">
          {links.map(({ label, url }) => (
            <a key={url} className="px-4 py-3 bg-cyan/5 border border-cyan/40 hover:border-cyan text-cyan font-mono text-sm"
              href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>
          ))}
        </div>
      </article>
      <footer className="flex flex-wrap items-center justify-between gap-3 mt-10 pt-5 border-t border-cyan/25">
        <ShareWork path={path} standalone />
        <HiringLinks />
      </footer>
    </main>
  );
}
