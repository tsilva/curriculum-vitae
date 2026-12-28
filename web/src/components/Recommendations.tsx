import recommendations from "../../../data/recommendations.json";
import { contactUrl } from "@/lib/site-config";

export function Recommendations() {
  return (
    <section aria-labelledby="recommendations" className="reveal mt-16">
      <div className="flex flex-wrap gap-3 items-center mb-6">
        <h3 id="recommendations" className="cv-heading scroll-mt-12">
          <span aria-hidden="true">&gt;</span> RECOMMENDATIONS
        </h3>
        <a href={contactUrl + "details/recommendations/"} target="_blank" rel="noopener noreferrer"
          className="cv-label text-cyan hover:underline">Read on LinkedIn ↗</a>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {recommendations.map(({ author, relationship, date, quote }) => (
          <figure key={author} className="flex flex-col gap-5 p-5 bg-surface/65 border-t border-cyan/40">
            <blockquote className="cv-copy text-[#d8e1eb]">
              <span className="text-cyan">“</span>{quote}<span className="text-cyan">”</span>
            </blockquote>
            <figcaption className="mt-auto cv-label text-cyan">
              {author}
              <span className="block cv-meta mt-1 text-[#aebfd2]">{relationship} · {date}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
