import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createContentLoader } from "./content/loader";
import type { ContentLoader } from "./content/loader";
import { createFsContentSource } from "./content/fs-content-source";

export { createFsContentSource } from "./content/fs-content-source";

// Resolves data/content relative to this package's location in the repo
// (packages/lesson-engine/src/node.ts -> repo root is 3 levels up), so
// callers get a loader wired to the real, authored content (C12) with no
// path of their own to pass in.
function repoContentRoot(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return join(here, "..", "..", "..", "data", "content");
}

export function createRepoContentLoader(): ContentLoader {
  return createContentLoader(createFsContentSource(repoContentRoot()));
}
