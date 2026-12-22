// Local static server that mimics production hosting: pretty URLs, 404.html,
// _redirects and the security headers from _headers. Usage: node src/serve.mjs [dir] [port]
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const DIR = path.resolve(process.argv[2] || "dist");
const PORT = Number(process.argv[3] || 4173);
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };

const sec = JSON.parse(await readFile(path.join(DIR, "security-headers.json"), "utf8")).headers.map((h) => [h.slice(0, h.indexOf(":")), h.slice(h.indexOf(":") + 1).trim()]);
const redirects = (await readFile(path.join(DIR, "_redirects"), "utf8")).split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split(/\s+/));

const exists = async (p) => { try { return (await stat(p)).isFile(); } catch { return false; } };

export function start(port = PORT) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    let p = decodeURIComponent(url.pathname);
    for (const [from, to, code] of redirects) {
      if (from.endsWith("/*") && p.startsWith(from.slice(0, -1))) { res.writeHead(Number(code), { Location: to.replace(":splat", p.slice(from.length - 1)) }); return res.end(); }
      if (from === p) { res.writeHead(Number(code), { Location: to }); return res.end(); }
    }
    let file = path.join(DIR, p);
    if (!file.startsWith(DIR)) { res.writeHead(400); return res.end(); }
    if (p.endsWith("/")) file = path.join(file, "index.html");
    else if (!path.extname(p) && (await exists(path.join(file, "index.html")))) { res.writeHead(301, { Location: p + "/" + url.search }); return res.end(); }
    let status = 200;
    if (!(await exists(file)) || path.basename(file).startsWith("_")) { file = path.join(DIR, "404.html"); status = 404; }
    const body = await readFile(file);
    res.writeHead(status, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", ...Object.fromEntries(sec) });
    res.end(body);
  });
  return new Promise((r) => server.listen(port, () => r(server)));
}

if (import.meta.url === `file://${process.argv[1]}`) { await start(); console.log(`Serving ${DIR} at http://localhost:${PORT}`); }
