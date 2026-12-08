// Warns (does not fail the build) when a committed reports/ evidence file
// contains an absolute path tied to one developer's machine (Windows drive
// paths, or a Unix home directory other than the CI runner's own).
// Repo is public: such paths should read `<repo>` instead. Scans every
// tracked file under reports/, including evidence predating this rule —
// warn-only, so old logs are never required to be rewritten.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const WINDOWS_DRIVE = /[A-Za-z]:\\/;
const FOREIGN_HOME = /\/(?:home|Users)\/(?!runner\/)[^/]+\//;

const trackedReportFiles = execFileSync("git", ["ls-files", "reports/"], {
  encoding: "utf-8",
})
  .split("\n")
  .filter(Boolean);

let flagged = 0;
for (const file of trackedReportFiles) {
  let content;
  try {
    content = readFileSync(file, "utf-8");
  } catch {
    continue; // binary or unreadable, skip
  }
  const lines = content.split("\n");
  lines.forEach((line, i) => {
    if (WINDOWS_DRIVE.test(line) || FOREIGN_HOME.test(line)) {
      flagged++;
      console.log(
        `::warning file=${file},line=${i + 1}::Absolute local-machine path in evidence log — use <repo> instead.`,
      );
    }
  });
}

if (flagged > 0) {
  console.log(
    `${flagged} line(s) with an absolute local-machine path in reports/.`,
  );
} else {
  console.log("No absolute local-machine paths found in reports/.");
}
