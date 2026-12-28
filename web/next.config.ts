import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import type { NextConfig } from "next";
import { isAbsolute, join, resolve } from "node:path";
import { withSentryConfig } from "@sentry/nextjs/config";


const sentryOrg = process.env.SENTRY_ORG?.trim() || "tsilva";
const sentryProject = process.env.SENTRY_PROJECT?.trim() || "curriculum-vitae";

const handoffSourceMaps = process.env.SENTRY_MAP_HANDOFF === "true";

async function injectServerDebugIds({ distDir }: { distDir: string }) {
  const cli = process.env.SENTRY_HANDOFF_CLI;
  if (!cli || !isAbsolute(cli)) {
    throw new Error("Missing the verified Sentry CLI for the source-map handoff.");
  }
  execFileSync(cli, ["sourcemaps", "inject", "."], {
    cwd: resolve(distDir, "server"),
    env: { HOME: process.env.RUNNER_TEMP, NODE_ENV: "production" },
    stdio: "inherit",
  });
}

const buildCommit = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA;
const buildSha = buildCommit && /^[0-9a-f]{40}$/.test(buildCommit) ? buildCommit : "";
const useR2 = process.env.NEXT_R2 === "true";
const cdn = "https://curriculum-vitae-r2.tsilva.eu/site-assets";
const showcaseDir = join(process.cwd(), "public", "showcase");
const showcaseHashes = useR2 ? Object.fromEntries(
  readdirSync(showcaseDir).sort().map(name => {
    if (!/^[a-z0-9-]+[.](mp4|webp)$/.test(name)) throw new Error("Unexpected showcase file " + name);
    const digest = createHash("sha256").update(readFileSync(join(showcaseDir, name))).digest("hex");
    return ["/showcase/" + name, digest];
  })
) : {};

const nextConfig: NextConfig = {
  // With deploymentId, Next otherwise reuses one path for changing route manifests.
  generateBuildId: () => buildSha ? `cv-${buildSha}` : null,
  ...(useR2 ? { assetPrefix: cdn + "/next", crossOrigin: "anonymous" as const } : {}),
  productionBrowserSourceMaps: handoffSourceMaps,
  ...(handoffSourceMaps ? { turbopack: { debugIds: true } } : {}),
  output: "export",
  outputFileTracingRoot: join(process.cwd(), ".."),
  env: {
    SENTRY_BUILD_SHA: buildSha,
    SHOWCASE_HASHES: JSON.stringify(showcaseHashes),
    ASSET_CACHE_TOKEN:
      process.env.ASSET_CACHE_TOKEN ||
      process.env.GIT_COMMIT_HASH ||
      "dev",
    GIT_COMMIT_HASH: process.env.GIT_COMMIT_HASH || "dev",
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "curriculum-vitae-r2.tsilva.eu",
      },
    ],
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
    // Disable features that can hurt performance
    optimizeServerReact: false,
  },
  compiler: {
    ...(handoffSourceMaps ? { runAfterProductionCompile: injectServerDebugIds } : {}),
    removeConsole: process.env.NODE_ENV === "production",
  },
  // Optimize bundle by excluding certain polyfills
  webpack: (config, { isServer, webpack }) => {
    // Only apply to client-side bundle
    if (!isServer) {
      const modernPolyfillShim = join(
        process.cwd(),
        "src/lib/empty-polyfill-module.js",
      );

      // Exclude certain heavy polyfills that aren't needed for modern browsers
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };

      // Next injects a legacy polyfill bundle into the App Router client runtime.
      // We only target modern browsers, so replace it with an empty module.
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(
          /(?:^|[\\/])build[\\/]polyfills[\\/]polyfill-module(?:\.js)?$/,
          modernPolyfillShim,
        ),
      );
    }
    return config;
  },
  // Enable trailing slashes for better SEO
  trailingSlash: true,
  // Disable powered by header
  poweredByHeader: false,
};

const isHostedBuild = process.env.VERCEL === "1" && Boolean(process.env.VERCEL_DEPLOYMENT_ID);

export default withSentryConfig(nextConfig, {
  useRunAfterProductionCompileHook: isHostedBuild && !handoffSourceMaps ? undefined : false,
  silent: !process.env.CI,
  org: sentryOrg,
  project: sentryProject,
  authToken: isHostedBuild && !handoffSourceMaps ? process.env.SENTRY_AUTH_TOKEN : undefined,
  sourcemaps: {
    disable: handoffSourceMaps || !isHostedBuild || !process.env.SENTRY_AUTH_TOKEN,
  },
  webpack: {
    disableSentryConfig: !isHostedBuild,
    treeshake: {
      removeDebugLogging: true,
    },
  },
});
