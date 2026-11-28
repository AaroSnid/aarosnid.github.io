// Builds the project list at build time from projects/manifest.json (order)
// and each projects/<slug>/project.json (details). Replaces the old
// client-side render-home.js / render-project.js.
import { readFile } from "node:fs/promises";

async function readJson(path) {
  return JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
}

export default async function () {
  const manifest = await readJson("../projects/manifest.json");

  return Promise.all(
    (manifest.projects || []).map(async ({ slug }) => {
      const data = await readJson(`../projects/${slug}/project.json`);
      if (data.slug && data.slug !== slug) {
        throw new Error(`projects/${slug}/project.json has slug "${data.slug}"; it must match its folder name.`);
      }
      return {
        tagline: "Project details coming soon.",
        githubLabel: "View on GitHub →",
        ...data,
        slug,
        // listing tag, e.g. "completed · version 1"
        tag: [data.status, data.version].filter(Boolean).join(" · ").toLowerCase(),
      };
    }),
  );
}
