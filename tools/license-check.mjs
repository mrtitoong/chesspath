// CI gate (TDD §13.1): checks every app's production dependency tree against
// the license allowlist, and apps/web's full tree (incl. devDependencies)
// against the named-package blocklist, then (re)writes
// THIRD_PARTY_NOTICES.md. Usage: node tools/license-check.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  BLOCKED_NAMES_BY_APP,
  buildNoticesMarkdown,
  evaluateReport,
} from "./license-check-core.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const APPS = [
  "@chesspath/web",
  "@chesspath/api",
  "@chesspath/realtime",
  "@chesspath/worker",
];

// shell:true is only needed on Windows, to invoke the pnpm.cmd shim; every
// argument below is a fixed literal, never external input, so this is safe
// on either platform.
const needsShell = process.platform === "win32";

function fetchReport(appName, { prodOnly }) {
  const args = ["licenses", "list", "--json", "--filter", appName];
  if (prodOnly) args.splice(3, 0, "--prod");
  const raw = execFileSync("pnpm", args, {
    cwd: root,
    encoding: "utf-8",
    shell: needsShell,
  });
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed.startsWith("No licenses")) return {};
  return JSON.parse(trimmed);
}

function main() {
  const allReports = {};
  const allViolations = [];
  for (const app of APPS) {
    const prodReport = fetchReport(app, { prodOnly: true });
    allReports[app] = prodReport;
    // Only fetch the devDependencies-inclusive tree for apps that actually
    // have a name-based blocklist (currently just apps/web) -- no point
    // paying for the extra pnpm call otherwise.
    const fullReport = BLOCKED_NAMES_BY_APP[app]
      ? fetchReport(app, { prodOnly: false })
      : prodReport;
    allViolations.push(...evaluateReport(app, prodReport, fullReport));
  }

  writeFileSync(
    path.join(root, "THIRD_PARTY_NOTICES.md"),
    buildNoticesMarkdown(allReports),
  );

  if (allViolations.length > 0) {
    for (const violation of allViolations) console.error(`FAIL: ${violation}`);
    console.error(`${allViolations.length} license violation(s) found.`);
    process.exit(1);
  }
  console.log(
    "All production dependencies pass the TDD §13.1 license allowlist.",
  );
}

main();
