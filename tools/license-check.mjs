// CI gate (TDD §13.1): checks every app's production dependency tree against
// the license allowlist and the apps/web named-package blocklist, then
// (re)writes THIRD_PARTY_NOTICES.md. Usage: node tools/license-check.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildNoticesMarkdown, evaluateReport } from "./license-check-core.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const APPS = [
  "@chesspath/web",
  "@chesspath/api",
  "@chesspath/realtime",
  "@chesspath/worker",
];

function fetchReport(appName) {
  // shell:true needed on Windows to invoke the pnpm.cmd shim; safe here since
  // every argument is a fixed literal, not external input.
  const raw = execFileSync(
    "pnpm",
    ["licenses", "list", "--json", "--prod", "--filter", appName],
    { cwd: root, encoding: "utf-8", shell: true },
  );
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed.startsWith("No licenses")) return {};
  return JSON.parse(trimmed);
}

function main() {
  const allReports = {};
  const allViolations = [];
  for (const app of APPS) {
    const report = fetchReport(app);
    allReports[app] = report;
    allViolations.push(...evaluateReport(app, report));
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
