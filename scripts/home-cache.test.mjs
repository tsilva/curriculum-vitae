import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const load = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("the homepage revalidates in browsers and caches only at Cloudflare for one day", async () => {
  const { headers } = JSON.parse(await load("web/vercel.json"));
  const home = headers.filter(rule => rule.source === "/").flatMap(rule => rule.headers);
  const values = home.filter(header => header.key.toLowerCase() === "cache-control");
  assert.equal(values.length, 1);
  const edge = home.filter(header => header.key.toLowerCase() === "cloudflare-cdn-cache-control");
  assert.deepEqual(edge.map(header => header.value), ["public, max-age=86400"]);
  assert.deepEqual(values[0].value.split(/,\s*/).sort(), ["max-age=0", "must-revalidate", "public"]);
});

test("only successful production delivery can trigger the pinned homepage refresh", async () => {
  const source = await load(".github/workflows/production-delivery.yml");
  assert.match(source, /uses: tsilva\/\.github\/\.github\/workflows\/broker-cv\.yml@[a-f0-9]{40}\s/);
  assert.doesNotMatch(source, /VERCEL_TOKEN|secrets:\s*inherit/);
  const refresh = source.split("\n  refresh:\n")[1];
  assert.match(refresh, /needs: production\n/);
  assert.match(refresh, /if: needs\.production\.result == 'success' && !inputs\.stage_prebuilt\n/);
  assert.match(refresh, /uses: tsilva\/\.github\/\.github\/workflows\/refresh-cv\.yml@[a-f0-9]{40}\n/);
  assert.doesNotMatch(refresh, /secrets:|checkout|purge_everything/);
});
