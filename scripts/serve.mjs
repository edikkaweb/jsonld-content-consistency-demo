import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
const root = path.resolve(process.argv.includes("--pages") ? "build/pages" : "dist");
const prefix = "/jsonld-content-consistency-demo/";
const port = Number(process.env.PORT || 4185);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".md": "text/plain; charset=utf-8",
};
const server=http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      let p = decodeURIComponent(url.pathname);
      if (p === "/") {
        res.writeHead(302, { location: prefix });
        res.end();
        return;
      }
      if (!p.startsWith(prefix)) throw new Error();
      p = p.slice(prefix.length);
      let file = path.resolve(root, p || "index.html");
      if (!file.startsWith(root + path.sep)) throw new Error();
      if ((await stat(file)).isDirectory())
        file = path.join(file, "index.html");
      const body = await readFile(file);
      res.writeHead(200, {
        "content-type": mime[path.extname(file)] || "application/octet-stream",
        "cache-control": "no-store",
      });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end("Non trouvé");
    }
  })
  .listen(port, "127.0.0.1", () =>
    console.log(`http://127.0.0.1:${server.address().port}${prefix}`),
  );
