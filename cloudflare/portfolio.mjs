// Bundle with scripts/build-portfolio-worker.ts. An unbuilt module passes through.
const routes = new Set(/* portfolio paths */);
const origin = "https://www.tsilva.eu";
const browser = "public, max-age=0, must-revalidate";
const bypass = /^(?:authorization|proxy-authorization|cookie|range|rsc|purpose|sec-purpose|x-middleware-.*|x-nextjs-.*|x-vercel-.*|next-.*|if-(?:match|unmodified-since|range))$/i;

function eligible(request, url) {
  return url.origin === origin && ["GET", "HEAD"].includes(request.method)
    && !request.url.includes("?") && ![...request.headers.keys()].some(k => bypass.test(k));
}

function forBrowser(response, method, status) {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", browser);
  headers.set("X-Portfolio-Cache", status);
  headers.delete("Cloudflare-CDN-Cache-Control");
  headers.delete("CDN-Cache-Control");
  return new Response(method === "HEAD" ? null : response.body, { headers });
}

function publicPage(response) {
  const h = response.headers;
  return response.status === 200 && /^text\/html(?:;|$)/i.test(h.get("content-type") || "")
    && !["set-cookie", "content-range", "cf-mitigated", "location"].some(k => h.has(k))
    && /^public,\s*max-age=0,\s*must-revalidate$/i.test(h.get("cache-control") || "")
    && !h.has("cloudflare-cdn-cache-control") && !h.has("cdn-cache-control")
    && /^(?:accept-encoding)?$/i.test(h.get("vary") || "");
}

export function portfolio(paths, upstream, storage) {
  return async (request, ctx) => {
    const url = new URL(request.url);
    const path = url.pathname;
    const canonical = path.endsWith("/") ? path : path + "/";
    if (!paths.has(canonical) || !eligible(request, url)) return upstream(request);
    if (path !== canonical) {
      return new Response(null, { status: 308, headers: {
        Location: canonical, "Cache-Control": browser, "X-Portfolio-Cache": "REDIRECT",
      } });
    }
    // Never use client headers to populate an anonymous entry. Cache API can
    // evaluate browser validators against a hit without changing its key.
    const key = new Request(origin + path);
    const validators = new Headers();
    for (const k of ["if-none-match", "if-modified-since"]) {
      if (request.headers.has(k)) validators.set(k, request.headers.get(k));
    }
    const hit = await storage.match(new Request(key, { headers: validators })).catch(() => undefined);
    if (hit && [200, 304].includes(hit.status) && hit.headers.has("X-Portfolio-Release")) {
      return forBrowser(hit, request.method, "HIT");
    }
    if (request.method === "HEAD" || [...validators].length) return upstream(request);
    const response = await upstream(key);
    if (!publicPage(response)) return response;
    const html = await response.clone().text();
    const versions = new Set([...html.matchAll(/https:\/\/curriculum-vitae-r2\.tsilva\.eu\/site-assets\/next\/_next\/static\/[^"\s?]+\?dpl=(gha-\d+-\d+)"/g)].map(m => m[1]));
    const release = html.match(/<html\b[^>]*\bdata-dpl-id="(gha-[1-9]\d*-[1-9]\d*)"/i)?.[1];
    if (versions.size !== 1 || !versions.has(release) || !html.includes('<link rel="canonical" href="' + key.url + '"')) return response;
    const headers = new Headers(response.headers);
    headers.delete("Age");
    headers.set("Cache-Control", "public, max-age=86400");
    headers.set("X-Portfolio-Release", release);
    const entry = new Response(response.body, { headers });
    ctx.waitUntil(storage.put(key, entry.clone()).catch(() => console.warn("Portfolio cache write failed")));
    return forBrowser(entry, "GET", "MISS");
  };
}

export default {
  fetch(request, env, ctx) {
    return portfolio(routes, fetch, caches.default)(request, ctx);
  },
};
