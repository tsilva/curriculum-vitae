const rawAssetCacheToken =
  process.env.ASSET_CACHE_TOKEN ||
  process.env.GIT_COMMIT_HASH ||
  "dev";

export const assetCacheToken =
  rawAssetCacheToken.replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 64) || "dev";

const showcase: Record<string, string> = JSON.parse(process.env.SHOWCASE_HASHES || "{}");

const hasShowcaseHashes = Object.keys(showcase).length > 0;

export function versionedAssetPath(path: string): string {
  if (hasShowcaseHashes && path.startsWith("/showcase/")) {
    const digest = showcase[path];
    if (!digest) throw new Error("Unpublished showcase file " + path);
    return `https://curriculum-vitae-r2.tsilva.eu/site-assets/${digest}${path}?v=${digest}`;
  }

  const hashIndex = path.indexOf("#");
  const base = hashIndex === -1 ? path : path.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : path.slice(hashIndex);
  const separator = base.includes("?") ? "&" : "?";

  return `${base}${separator}v=${encodeURIComponent(assetCacheToken)}${hash}`;
}
