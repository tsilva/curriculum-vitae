#!/usr/bin/env node

import { readFileSync } from "node:fs";

const dependencyFields = [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
  "peerDependencies",
];
const forbiddenSpec = /^(?:file|git|git\+[^:]+|https?|link|workspace):/i;
const failures = [];
const manifests = ["package.json", "web/package.json"].map((path) => ({
  path,
  data: JSON.parse(readFileSync(path, "utf8")),
}));

for (const { path, data: manifest } of manifests) {
  for (const field of dependencyFields) {
    for (const [name, specifier] of Object.entries(manifest[field] ?? {})) {
      if (typeof specifier === "string" && forbiddenSpec.test(specifier)) {
        failures.push(`${path}: ${field}.${name} uses forbidden source ${specifier}`);
      }
    }
  }
}

const [root, web] = manifests;
if (!/^pnpm@\d+\.\d+\.\d+$/.test(root.data.packageManager) || web.data.packageManager !== root.data.packageManager) {
  failures.push("Both manifests must pin the same pnpm version.");
}

for (const path of ["pnpm-lock.yaml", "web/pnpm-lock.yaml"]) {
  const lock = readFileSync(path, "utf8");
  for (const pattern of [/\b(?:file|git|git\+[^:]+|https?|link|workspace):/gi, /^\s*tarball:/gim]) {
    if (pattern.test(lock)) {
      failures.push(`${path} contains a forbidden non-registry source (${pattern})`);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("Dependency manifests and locks use registry-only sources.");
