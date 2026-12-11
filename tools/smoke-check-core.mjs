// Pure smoke-check logic (TDD §14): given an already-open Playwright `page`,
// navigate to `url`, wait for the first screen to render, and report any
// console.error, uncaught page error, or failed network request. Takes the
// page as a parameter (rather than owning the browser) so the same check can
// run against the real build or a fixture page in a self-test.
export async function runSmokeCheck(
  page,
  { url, waitForSelector, timeoutMs = 10_000 },
) {
  const problems = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      problems.push(`console.error: ${msg.text()}`);
    }
  });

  page.on("pageerror", (error) => {
    problems.push(`pageerror: ${error.message}\n${error.stack ?? ""}`);
  });

  page.on("requestfailed", (request) => {
    problems.push(
      `requestfailed: ${request.url()} (${request.failure()?.errorText ?? "unknown"})`,
    );
  });

  page.on("response", (response) => {
    if (response.status() >= 400) {
      problems.push(`http ${response.status()}: ${response.url()}`);
    }
  });

  await page.goto(url, { waitUntil: "load", timeout: timeoutMs });

  try {
    // state: "attached" -- the first screen's root element (e.g. an empty
    // <div id="app" />) can have zero area, which Playwright's default
    // "visible" state would never consider satisfied.
    await page.waitForSelector(waitForSelector, {
      timeout: timeoutMs,
      state: "attached",
    });
  } catch {
    problems.push(
      `first screen never appeared: selector '${waitForSelector}' not found within ${timeoutMs}ms`,
    );
  }

  return { ok: problems.length === 0, problems };
}
