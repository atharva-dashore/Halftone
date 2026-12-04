// Serves the static build in ./out with the same headers vercel.json sets in production,
// so `npm start` previews exactly what will ship (including the Content-Security-Policy).
// No dependencies. Usage: npm run build && npm start [-- --port 4000]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = join(process.cwd(), "out");
const portArg = process.argv.indexOf("--port");
const PORT = Number(portArg > 0 ? process.argv[portArg + 1] : process.env.PORT) || 3000;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

// vercel.json "source" patterns used here are plain regular expressions over the path.
const { headers: rules = [] } = JSON.parse(await readFile("vercel.json", "utf8"));
const headerRules = rules.map((r) => ({ test: new RegExp(`^${r.source}$`), headers: r.headers }));

async function resolve(pathname) {
  const safe = normalize(decodeURIComponent(pathname));
  for (const candidate of [safe, join(safe, "index.html"), `${safe}.html`]) {
    const file = join(ROOT, candidate);
    if (!file.startsWith(ROOT)) break; // blocks ../ traversal out of ./out
    const info = await stat(file).catch(() => null);
    if (info?.isFile()) return { file, status: 200 };
  }
  return { file: join(ROOT, "404.html"), status: 404 };
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? "/", "http://localhost");
  const { file, status } = await resolve(pathname);
  const headers = { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" };
  for (const rule of headerRules) {
    if (rule.test.test(pathname)) for (const { key, value } of rule.headers) headers[key] = value;
  }
  // Production runs on HTTPS; upgrading requests would break plain-HTTP localhost.
  if (headers["Content-Security-Policy"]) {
    headers["Content-Security-Policy"] = headers["Content-Security-Policy"].replace(/;\s*upgrade-insecure-requests/, "");
  }
  try {
    res.writeHead(status, headers).end(await readFile(file));
  } catch {
    res.writeHead(500).end("Server error");
  }
}).listen(PORT, () => console.log(`Previewing ./out at http://localhost:${PORT}`));
