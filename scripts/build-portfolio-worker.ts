import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { portfolioPages } from "../web/src/lib/portfolio-pages";

const paths = [...portfolioPages.keys()].sort();
if (!paths.length || paths.some(p => !/^\/(?:projects|oss)\/[a-zA-Z0-9_-][a-zA-Z0-9._-]*\/$/.test(p))) {
  throw Error("Review unexpected portfolio paths before publishing");
}
const template = readFileSync(resolve(__dirname, "../cloudflare/portfolio.mjs"), "utf8");
const marker = "/* portfolio paths */";
if (template.split(marker).length !== 2) throw Error("Missing or repeated route marker");
process.stdout.write(template.replace(marker, JSON.stringify(paths)));
