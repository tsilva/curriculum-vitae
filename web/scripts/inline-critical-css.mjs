import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "postcss";

// Work on the static homepage only. Keep the original Next chunks and their
// deployment URLs intact for hydration, font versioning and lazy sections.
const page = "out/index.html";
const html = readFileSync(page, "utf8");
const classes = new Set(
  Array.from(html.matchAll(/ class="([^"]+)"/g), match => match[1]).join(" ").split(/\s+/),
);

function initialStyles(file) {
  const css = parse(readFileSync(file, "utf8"), { from: file });
  // Keep the metric-adjusted local fallbacks. Relative font URLs belong to
  // the external stylesheet, where the publisher fingerprints them.
  css.walkAtRules("font-face", rule => {
    if (rule.some(node => node.prop === "src" && node.value.includes("url("))) rule.remove();
  });
  css.walkAtRules("layer", layer => {
    if (layer.params !== "utilities") return;
    layer.walkRules(rule => {
      // Tailwind escapes punctuation in responsive and arbitrary classes.
      // Keep complex or unknown selectors unless every branch can be ruled out.
      const unused = rule.selectors.every(selector => {
        const name = selector.match(/^\.((?:[\w-]|\\[^\da-f])+)(?=[: >~+.]|$)/i)?.[1];
        return name && !classes.has(name.replaceAll("\\", ""));
      });
      if (unused) rule.remove();
    });
  });
  const result = css.toString();
  if (/<\/style|url\(\s*["']?\.\./i.test(result)) {
    throw new Error(`Unexpected inline CSS in ${file}`);
  }
  return result;
}

const links = /<link rel="stylesheet" href="[^"]*\/_next\/static\/chunks\/([\w-]+\.css)(?:\?[^"]*)?"[^>]*>/g;
const head = html.slice(0, html.indexOf("</head>"));
const sheets = [...head.matchAll(links)];
if (!sheets.length) throw new Error("Missing Next homepage stylesheets");

const styles = sheets.map(([, name]) => initialStyles(`out/_next/static/chunks/${name}`));
const deferred = head.replace(links, link =>
  link.replace("<link ", `<link media="print" onload="this.media='all'" `) +
  `<noscript>${link}</noscript>`
);
const start = sheets[0].index;
const inline = `<style>${styles.join("\n")}</style>`;
writeFileSync(page, head.slice(0, start) + inline + deferred.slice(start) + html.slice(head.length));
