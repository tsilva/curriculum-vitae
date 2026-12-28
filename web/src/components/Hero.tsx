import Image from "next/image";
import { versionedAssetPath } from "@/lib/cache-token";
import { HiringLinks } from "./HiringLinks";
import { showHiringCTA, contactUrl } from "@/lib/site-config";
import { SocialLinks } from "./SocialLinks";
import { Backstory } from "./Backstory";
import { HeroHud } from "./HeroHud";
import styles from "./Hero.module.css";

const tynkerMilestone =
  "https://www.tynker.com/about/press/2023/05-tynker-coding-for-kids-celebrates-milestone-achievement-100m-students-150k-schools-and-160m-apps-created";
const external = { target: "_blank", rel: "noopener noreferrer" };

export function Hero({ tldr }: { tldr: string }) {
  return (
    <section id="hero" aria-labelledby="name" className={styles.hero}>
      <SocialLinks className={styles.social} />
      <div className={styles.profile}>
        <div className={styles.target}>
          <div className={styles.portrait}>
            <Image src={versionedAssetPath("/avatar.webp")} alt="Tiago Silva" width={280} height={280} preload />
            <div className={styles.scanner} aria-hidden="true" />
          </div>
        </div>
        <div className={styles.copy}>
          <h1 id="name">TIAGO SILVA</h1>
          <p className={styles.role}>Founding Engineer <span>· Full-Stack &amp; AI</span></p>
          <p className={styles.intro}>Give me a hard problem. I’ll take it to production.</p>
          <div className={styles.actions}>
            {showHiringCTA && (
              <a href={contactUrl} {...external} aria-label="Let's talk on LinkedIn">
                Let&apos;s talk <span aria-hidden="true">↗</span>
              </a>
            )}
            <a href="#projects">View projects <span aria-hidden="true">↓</span></a>
            <Backstory tldr={tldr} />
          </div>
          {showHiringCTA && (
            <p className={styles.location}>
              <span>Based in Portugal</span> · <span>Open to remote US roles</span>
            </p>
          )}
          <HiringLinks resumeOnly={showHiringCTA} />
        </div>
      </div>

      <ul className={styles.stats} aria-label="Career highlights">
        <li><b>20+</b> Years shipping <br />software</li>
        <li><b>10+ <small>yrs</small></b> Remote for <br />US companies</li>
        <li><b>60+</b> Projects <br />shipped</li>
        <li>
          <a
            href={tynkerMilestone}
            {...external}
            title="Tynker reported reaching over 100 million students worldwide in May 2023."
            aria-label="100M+ users served, based on Tynker’s 2023 student milestone"
          >
            <b>100M+</b> Users <br />served
          </a>
        </li>
      </ul>

      <HeroHud />
    </section>
  );
}
