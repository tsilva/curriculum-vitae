import { test } from "node:test";
import assert from "node:assert/strict";
import { portfolio } from "../cloudflare/portfolio.mjs";

const path = "/projects/example/";
const url = "https://www.tsilva.eu" + path;
const browser = "public, max-age=0, must-revalidate";
const page = (version="gha-10-1") =>
  '<html data-dpl-id="' + version + '"><link rel="canonical" href="' + url + '"/><script src="https://curriculum-vitae-r2.tsilva.eu/site-assets/next/_next/static/chunks/a.js?dpl=' + version + '"></script>';
function setup() {
  const calls = [], cache = new Map(), writes = [];
  const state = { html: page(), headers: {}, status: 200 };
  const handle = portfolio(new Set([path]), async req => {
    calls.push(req);
    return new Response(state.html, {status: state.status, headers: {
      "content-type": "text/html; charset=utf-8", "cache-control": browser, Age: "350", ...state.headers,
    }});
  }, {
    async match(key) { return cache.get(key.url)?.clone(); },
    async put(key, response) { cache.set(key.url, response); },
  });
  const get = async (target=url, init) => {
    const response = await handle(new Request(target, init), { waitUntil: p => writes.push(p) });
    await Promise.all(writes);
    return response;
  };
  return { calls, cache, get, state };
}

test("only exact slashless portfolio URLs redirect without contacting the origin", async () => {
  const { get, calls, cache } = setup();
  for (const method of ["GET","HEAD"]) {
    const r = await get(url.slice(0,-1), {method});
    assert.equal(r.status, 308);
    assert.equal(r.headers.get("location"), path);
    assert.equal(r.headers.get("cache-control"), browser);
  }
  assert.equal(calls.length, 0);
  assert.equal(cache.size, 0);
});

test("cold GET, warm GET and HEAD, promotion and rollback", async () => {
  const { get, calls, cache, state } = setup();
  for (const version of ["gha-10-1", "gha-11-1", "gha-10-1"]) {
    state.html = page(version);
    cache.clear();
    const cold = await get(url, {headers: {"x-extra": "not for the cache"}});
    assert.equal(cold.headers.get("x-portfolio-cache"), "MISS");
    assert.equal(cold.headers.get("cache-control"), browser);
    assert.equal(calls.at(-1).headers.has("x-extra"), false);
    assert.equal(cache.get(url).headers.get("cache-control"), "public, max-age=86400");
    assert.equal(cache.get(url).headers.has("age"), false);
    const hot = await get();
    assert.equal(hot.headers.get("x-portfolio-cache"), "HIT");
    assert.equal(hot.headers.get("x-portfolio-release"), version);
    assert.equal(await hot.text(), state.html);
    const head = await get(url, {method: "HEAD"});
    assert.equal(head.body, null);
    assert.equal(head.headers.get("cache-control"), browser);
  }
  assert.equal(calls.length, 3);
});

test("unlisted, private and framework requests bypass warm HTML and redirects", async () => {
  const { get, calls } = setup();
  await get();
  const bypass = async (target, init) => {
    const before = calls.length;
    const r = await get(target, init);
    assert.equal(r.headers.has("x-portfolio-cache"), false);
    assert.equal(calls.length, before+1);
  };
  for (const target of [url+"?a",url+"?",url+"index.txt",url.replace("https:", "http:"),
    url.replace("www.", ""),url.replace("example","unknown"),url+"nested/"]) await bypass(target);
  for (const target of [url,url.slice(0,-1)]) {
    await bypass(target,{method:"POST"});
    for (const k of ["authorization","cookie","range","rsc","next-router-state-tree","next-router-prefetch",
      "next-url","x-nextjs-data","x-middleware-prefetch","purpose","sec-purpose","x-vercel-protection-bypass"]) {
      await bypass(target,{headers:{[k]:"1"}});
    }
  }
});

test("do not store responses without a safe public policy, canonical and unique release", async () => {
  for (const change of [{status:404},{status:500},{html:page("wrong")},{html:page().replace("gha-10-1","gha-9-1")},{html:page()+page("gha-11-1")},
    {html:page().replace(path,"/")}, ...["set-cookie","cf-mitigated","vary","cache-control","content-type",
      "cloudflare-cdn-cache-control","cdn-cache-control"].map(k=>({headers:{[k]:"private"}}))]) {
    const { get, state, cache } = setup();
    Object.assign(state,change);
    await get();
    assert.equal(cache.size, 0);
  }
});
