import fs from "node:fs";
import path from "node:path";
import { publicGithubRepos, relatedSites } from "@/lib/oss-showcase";

export const dynamic = "force-static";

const CV_DATA_PATH = path.resolve(process.cwd(), "src", "data", "cv-data.json");

export function GET() {
  const cvData = JSON.parse(fs.readFileSync(CV_DATA_PATH, "utf-8")) as Record<string, unknown>;

  const payload = {
    ...cvData,
    open_source: publicGithubRepos,
    related_sites: relatedSites,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
