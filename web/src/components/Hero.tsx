import Image from "next/image";
import { versionedAssetPath } from "@/lib/cache-token";
import { Backstory } from "./Backstory";
import { contactUrl, showHiringCTA } from "@/lib/site-config";
import { SocialLinks } from "./SocialLinks";
import { HeroHud } from "./HeroHud";
import styles from "./Hero.module.css";

const tynkerMilestone =
  "https://www.tynker.com/about/press/2023/05-tynker-coding-for-kids-celebrates-milestone-achievement-100m-students-150k-schools-and-160m-apps-created";
const external = { target: "_blank", rel: "noopener noreferrer" };

export function Hero({ tldr }: { tldr: string }) {
  return (
    <section id="hero" aria-labelledby="name" className={styles.hero}>
      <SocialLinks className={styles.social} />

      <div className={styles.scanLabel} aria-hidden="true">◈ SCAN COMPLETE ◈</div>
      <div className={styles.subject} aria-hidden="true">SUBJECT IDENTIFIED</div>
      <div className={styles.target}>
        <div className={styles.identity} aria-hidden="true">
          <strong>■ SCAN ACTIVE</strong>
          <span>ID: <b>TSV-1984</b></span>
          <span>CLASS: <em>ENGINEER</em></span>
          <span>THREAT: <b>NONE</b></span>
        </div>
        <div className={styles.portrait}>
          <Image src={versionedAssetPath("/avatar.webp")} alt="Tiago Silva" width={116} height={116} preload />
          <div className={styles.scanner} aria-hidden="true" />
        </div>
        <div className={styles.coordinates}>
          <strong aria-hidden="true">REC <i>●</i></strong>
          <span className={styles.country}>Portugal</span>
          <span aria-hidden="true">LAT: <b>38.7223</b></span>
          <span aria-hidden="true">LON: <b>-9.1393</b></span>
        </div>
      </div>
      <h1 id="name">TIAGO SILVA</h1>
      <p className={styles.role}>Founding Engineer <span>Full-Stack &amp; AI</span></p>
      <p className={styles.intro}>
        Give me a hard problem. <span>I’ll take it to production.</span>
      </p>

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

      <div className={styles.actions}>
        {showHiringCTA && (
          <a href={contactUrl} {...external} aria-label="Let's talk on LinkedIn">
            Let&apos;s talk <span aria-hidden="true">↗</span>
          </a>
        )}
        <a href="#projects">See what I&apos;ve built <span aria-hidden="true">↓</span></a>
        <Backstory tldr={tldr} />
      </div>
      {showHiringCTA && <p className={styles.location}>Open to remote US roles</p>}
      <HeroHud />
    </section>
  );
}
