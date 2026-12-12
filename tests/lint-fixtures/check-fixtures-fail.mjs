// Asserts each lint fixture DOES trigger its expected rule error.
// Each fixture is linted via stdin under a virtual path matching the
// eslint.config.js globs, so fixtures stay out of the real app tree.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

const cases = [
  {
    file: "i18next-violation.tsx",
    virtualPath: "apps/web/src/__fixture__.tsx",
    expectedRule: "i18next/no-literal-string",
  },
  {
    file: "boundary-violation.ts",
    virtualPath: "packages/chess-core/src/__fixture__.ts",
    expectedRule: "no-restricted-imports",
  },
  {
    file: "node-import-violation.ts",
    virtualPath: "packages/lesson-engine/src/__fixture__.ts",
    expectedRule: "no-restricted-imports",
  },
  {
    file: "boundary-violation.ts",
    virtualPath: "packages/lesson-engine/src/__fixture__.ts",
    expectedRule: "no-restricted-imports",
  },
];

let failures = 0;

for (const { file, virtualPath, expectedRule } of cases) {
  const content = readFileSync(path.join(here, file), "utf-8");
  let output = "";
  let exitCode = 0;
  // Windows requires shell:true to invoke a .cmd shim (pnpm.cmd) directly;
  // safe here since all arguments are fixed literals, not external input.
  try {
    output = execFileSync(
      "pnpm",
      ["exec", "eslint", "--stdin", "--stdin-filename", virtualPath, "-"],
      { cwd: root, input: content, encoding: "utf-8", shell: true },
    );
  } catch (err) {
    exitCode = err.status ?? 1;
    output = (err.stdout ?? "") + (err.stderr ?? "");
  }

  if (exitCode === 0) {
    console.error(`FAIL: ${file} expected to error but passed clean.`);
    failures++;
    continue;
  }
  if (!output.includes(expectedRule)) {
    console.error(
      `FAIL: ${file} errored but not with rule '${expectedRule}'.\n${output}`,
    );
    failures++;
    continue;
  }
  console.log(`OK: ${file} -> ${expectedRule} (as expected).`);
}

if (failures > 0) {
  console.error(`${failures} fixture check(s) failed.`);
  process.exit(1);
}
console.log("All lint fixtures failed lint as expected.");
