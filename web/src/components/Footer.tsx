import { versionedAssetPath } from "@/lib/cache-token";

const socialLinks = [
  {
    label: "GitHub",
    url: "https://github.com/tsilva",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
      </svg>
    ),
  },
  {
    label: "X",
    url: "https://x.com/tiagosilva",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    label: "LinkedIn",
    url: "https://www.linkedin.com/in/engtiagosilva/",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
  {
    label: "Hugging Face",
    url: "https://huggingface.co/tsilva",
    icon: (
      <span
        aria-hidden="true"
        className="block w-6 h-6 -m-0.5 bg-current"
        style={{
          maskImage: `url("${versionedAssetPath('/hugging-face.svg')}")`,
          maskSize: "contain",
          maskPosition: "center",
          maskRepeat: "no-repeat",
        }}
      />
    ),
  },
  {
    label: "YouTube",
    url: "https://www.youtube.com/@tiagoshiruba",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
];

export function Footer() {
  return (
    <footer className="border-t border-cyan/20 bg-base-light/30 py-12 pb-24 lg:pb-16">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col items-center gap-4">
          <nav aria-label="Social profiles" className="flex flex-wrap justify-center gap-2">
            {socialLinks.map(({ label, url, icon }) => (
              <a
                key={label}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                title={label}
                className="grid size-11 place-items-center text-steel-dim transition-colors hover:text-cyan"
              >
                {icon}
              </a>
            ))}
          </nav>

          {/* Decorative element */}
          <div className="flex items-center gap-2">
            <span className="text-cyan/40 text-xs">&#x250C;&#x2500;&#x2500;&#x2500;</span>
            <div className="w-12 h-px bg-cyan/30" />
            <span className="text-kiroshi-red text-xs">&#x25C6;</span>
            <div className="w-12 h-px bg-cyan/30" />
            <span className="text-cyan/40 text-xs">&#x2500;&#x2500;&#x2500;&#x2510;</span>
          </div>
          
          <p className="font-[family-name:var(--font-mono)] text-sm text-neon-green/70 tracking-wider">
            {"// END_OF_TRANSMISSION"}
          </p>
          
          <div className="flex items-center gap-2 mt-1">
            <span className="w-2 h-2 rounded-full bg-kiroshi-red/50 animate-pulse" />
            <p className="font-[family-name:var(--font-mono)] text-xs text-steel-dim">
              &copy; {new Date().getFullYear()} tsilva &mdash; all_rights_reserved.dat
            </p>
            <span className="w-2 h-2 rounded-full bg-kiroshi-red/50 animate-pulse" />
          </div>
          
          <div className="text-cyan/20 font-[family-name:var(--font-mono)] text-[10px] tracking-[0.3em] mt-2">
            KIROSHI_OPTICS_DISCONNECT
          </div>

          <div className="font-[family-name:var(--font-mono)] text-[10px] text-steel-dim/60 mt-1">
            build: {process.env.GIT_COMMIT_HASH || 'unknown'}
          </div>
        </div>
      </div>
    </footer>
  );
}
