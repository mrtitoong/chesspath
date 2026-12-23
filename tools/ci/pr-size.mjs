// Prints the hand-written code/config line count of a PR (ADR-009 counting
// rule) and warns, without failing the build, when it exceeds 400 lines.
// Usage: node tools/ci/pr-size.mjs <base-sha>
import { execFileSync } from "node:child_process";

const base = process.argv[2];
if (!base) {
  console.error("Usage: node tools/ci/pr-size.mjs <base-sha>");
  process.exit(0);
}

// ADR-009 #2-3: lockfile, reports/ evidence, design data (data/**,
// locales/**, tests/fixtures/**/*.json), and vendored engine binaries
// (apps/web/public/engine/**, nobody hand-writes these, integrity is
// checked via SHA256SUMS + docs/licenses.md instead) are excluded from the
// 400-line cap.
const excludePathspecs = [
  ":!pnpm-lock.yaml",
  ":!reports/**",
  ":!data/**",
  ":!locales/**",
  ":!tests/fixtures/**/*.json",
  ":!apps/web/public/engine/**",
];

const diffOutput = execFileSync(
  "git",
  ["diff", "--numstat", `${base}...HEAD`, "--", ".", ...excludePathspecs],
  { encoding: "utf-8" },
);

let total = 0;
for (const line of diffOutput.split("\n").filter(Boolean)) {
  const [added, deleted] = line.split("\t");
  if (added === "-" || deleted === "-") continue; // binary file
  total += Number(added) + Number(deleted);
}

console.log(`PR size (code/config, ADR-009 counting): ${total} lines`);
if (total > 400) {
  console.log(
    `::warning::PR size is ${total} lines of code/config, over the 400-line guideline (ADR-009). Not blocking — TD decides case by case.`,
  );
}
