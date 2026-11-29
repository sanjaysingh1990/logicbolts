// Regenerates /sitemap.xml from the HTML files in the repo.
// Usage: node tools/sitemap.mjs
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const ORIGIN = "https://www.logicbolts.si";

// Paths left out of the sitemap: duplicates, unreleased-app policies,
// app-link handlers, internal docs and vendor code.
const EXCLUDE = [
  /^\./, /^docs\//, /^lib\//, /^tools\//, /^node_modules\//, /^logicbolts\//,
  /^helptopics\//,                 // older copies of the ClassMate+ help pages
  /^privacy_policy_.+\.html$/,     // policies for apps not yet on the stores
  /^404\.html$/,
  /^apps\/petos\/(join|invite)\.html$/,
  /^apps\/_template\//,
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(ROOT, full).split(sep).join("/");
    if (EXCLUDE.some((re) => re.test(rel))) continue;
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith(".html")) out.push(rel);
  }
  return out;
}

function lastmod(rel) {
  try {
    const d = execFileSync("git", ["log", "-1", "--format=%cs", "--", rel], { cwd: ROOT }).toString().trim();
    if (d) return d;
  } catch {}
  return new Date().toISOString().slice(0, 10);
}

const pages = walk(ROOT)
  .filter((rel) => !/<meta[^>]+name="robots"[^>]+noindex/i.test(readFileSync(join(ROOT, rel), "utf8")))
  .sort((a, b) => a.split("/").length - b.split("/").length || a.localeCompare(b));

const urls = pages.map((rel) => {
  const path = rel.replace(/(^|\/)index\.html$/, "$1");
  const priority = rel === "index.html" ? "1.0" : /^apps\/[^/]+\/index\.html$/.test(rel) ? "0.9" : "0.5";
  return `  <url><loc>${ORIGIN}/${path}</loc><lastmod>${lastmod(rel)}</lastmod><priority>${priority}</priority></url>`;
});

writeFileSync(join(ROOT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
console.log(`sitemap.xml: ${urls.length} URLs`);
