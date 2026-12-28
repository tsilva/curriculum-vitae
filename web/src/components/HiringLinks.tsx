import { contactUrl, resumeUrl } from "@/lib/site-config";

export function HiringLinks({ resumeOnly = false }: { resumeOnly?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 cv-meta text-[#c5d0e2]">
      {!resumeOnly && (
        <>
          <span>Portugal</span>
          <span aria-hidden="true" className="text-[#ff537a]">·</span>
          <a className="py-2 text-[#87dcff] hover:underline" href={contactUrl} target="_blank" rel="noopener noreferrer">
            Contact me <span aria-hidden="true">↗</span>
          </a>
          <span aria-hidden="true" className="text-[#ff537a]">·</span>
        </>
      )}
      <a className="py-2 text-[#87dcff] hover:underline" href={resumeUrl} download>
        Résumé <span aria-hidden="true">↓</span>
      </a>
    </div>
  );
}
