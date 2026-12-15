import Image from "next/image";
import { versionedAssetPath } from "@/lib/cache-token";
import { showHiringCTA } from "@/lib/site-config";
import { SocialLinks } from "./SocialLinks";
import { HeroHud } from "./HeroHud";
import styles from "./Hero.module.css";

const tynkerMilestone =
  "https://www.tynker.com/about/press/2023/05-tynker-coding-for-kids-celebrates-milestone-achievement-100m-students-150k-schools-and-160m-apps-created";
const external = { target: "_blank", rel: "noopener noreferrer" };

export function Hero() {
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
        <div className={styles.coordinates} aria-hidden="true">
          <strong>REC <i>●</i></strong>
          <span>LAT: <b>38.7223</b></span>
          <span>LON: <b>-9.1393</b></span>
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
          <a href="https://www.linkedin.com/in/engtiagosilva/" {...external} aria-label="Let's talk on LinkedIn">
            Let&apos;s talk <span aria-hidden="true">↗</span>
          </a>
        )}
        <a href="#projects">See what I&apos;ve built <span aria-hidden="true">↓</span></a>
      </div>
      {showHiringCTA && (
        <p className={styles.location}>
          <span>Based in Portugal</span>
          <span>Open to remote US roles</span>
        </p>
      )}
      <HeroHud />
    </section>
  );
}

export function CareerIntro() {
  return (
    <section className={styles.story} aria-labelledby="career-heading">
      <h2 id="career-heading"><span aria-hidden="true">&gt;</span> BACKSTORY</h2>
      <div className={styles.bio}>
        <p>
          Started at <strong>Microsoft</strong>. <span className={styles.coFounder}>Co-founded <strong>Hive Solutions</strong>.</span>
          <span className={styles.highlights}>
            <span>(8½ years</span>
            <span>SaaS products</span>
            <span>Built software for 20+ US companies)</span>
          </span>
        </p>
        <p>
          Then came <strong>Tynker</strong>, from early engineer to post-acquisition.
          <span className={styles.highlights}>
            <span>(Nearly 8 years</span>
            <span>
              <a
                href="https://www.tynker.com/about/press/2016/06-tynker-expands-K-12-computer-science-curriculum"
                {...external}
                title="Tynker reported 32M+ students in June 2016, three months before I joined."
              >30M</a>
              {" → "}
              <a href={tynkerMilestone} {...external} title="Tynker reported 100M+ students in May 2023.">
                100M+ students
              </a>
            </span>
            <span>
              <a
                className={styles.deal}
                href="https://techcrunch.com/2021/09/16/byjus-acquires-coding-platform-tynker-for-200-million-in-us-expansion-push/"
                {...external}
              >$200M acquisition</a>)
            </span>
          </span>
        </p>
        <div>
          <p className={styles.now}>Now Fully AI-pilled.</p>
          <div className={styles.links}>
            <a
              href="https://github.com/tsilva/college-cerebro"
              {...external}
              title="In 2005, I wrote my first neural network from scratch in C++."
              aria-label="Early symptoms in 2005. My first neural network, written from scratch in C++, on GitHub"
            >
              Early symptoms in 2005<span aria-hidden="true">&nbsp;↗</span>
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/tsilva?tab=repositories"
              {...external}
              title="See what I’ve been building on GitHub."
              aria-label="Coding agents made it worse. Explore my GitHub repositories"
            >
              Coding agents made it worse<span aria-hidden="true">&nbsp;↗</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
