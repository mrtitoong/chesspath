// Minimal static file server used only to let a headless browser load a
// built (or fixture) directory over http:// -- Playwright needs a real
// origin, not file://, for ES module scripts to load correctly.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { URL } from "node:url";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
};

export function startStaticServer(rootDirInput, port) {
  const rootDir = path.resolve(rootDirInput);
  const server = createServer((req, res) => {
    const urlPath = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    const relative = urlPath.endsWith("/") ? `${urlPath}index.html` : urlPath;
    const filePath = path.join(rootDir, relative);
    if (filePath !== rootDir && !filePath.startsWith(rootDir + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    readFile(filePath)
      .then((content) => {
        const ext = path.extname(filePath);
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] ?? "application/octet-stream",
        });
        res.end(content);
      })
      .catch(() => {
        res.writeHead(404).end("Not found");
      });
  });

  return new Promise((resolve) => {
    server.listen(port, () => {
      resolve({
        close: () => new Promise((res) => server.close(res)),
      });
    });
  });
}
