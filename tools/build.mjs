// LogicBolts static build. No dependencies.
//
//   node tools/build.mjs           regenerate marked regions + sitemap.xml
//   node tools/build.mjs --check   fail if any region is stale or an app page
//                                  misses a required SEO tag (CI / pre-merge)
//
// Pages contain regions like  <!-- build:footer --> … <!-- /build:footer -->
// whose contents are generated from data/projects.json and the partials here.
// Everything outside a region is hand-written and left untouched.
//
// Adding a new app:
//   1. Copy apps/_template/ to apps/<slug>/ and fill it in (see the comment at
//      the top of the template), remove its noindex tag.
//   2. Add an entry to data/projects.json (icon + screenshots in assets/img/apps/).
//   3. Run `node tools/build.mjs`, then `node tools/build.mjs --check`.

import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://www.logicbolts.si";
const CHECK = process.argv.includes("--check");
const data = JSON.parse(readFileSync(join(ROOT, "data/projects.json"), "utf8"));
const sprite = readFileSync(join(ROOT, "tools/partials/sprite.html"), "utf8").trim();

/* ---------------- helpers ---------------- */
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const icon = (id) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
const delay = (i, step = 0.06) => (i % 3 ? ` style="--d:${((i % 3) * step).toFixed(2)}s"` : "");
const firstSentence = (s) => (s.match(/^.*?[.!?](\s|$)/) || [s])[0].trim();

/* ---------------- partials ---------------- */
function header({ home = false, current = "" } = {}) {
  const items = [
    ["apps", "Our apps", home ? "#apps" : "/apps/"],
    ["work", "Client work", home ? "#work" : "/work/"],
    ["services", "Services", home ? "#services" : "/#services"],
    ["process", "Process", home ? "#process" : "/#process"],
    ["team", "Team", home ? "#team" : "/#team"],
  ];
  const links = items
    .map(([key, label, href]) => `      <a href="${href}"${current === key ? ' aria-current="page"' : ""}>${label}</a>`)
    .join("\n");
  return `<a class="skip-link" href="#main">Skip to content</a>

<header class="site-header">
  <div class="wrap">
    <a class="brand" href="/" aria-label="LogicBolts home">
      <svg class="brand-mark" aria-hidden="true"><use href="#i-bolt"/></svg>
      <span>Logic<b>Bolts</b></span>
    </a>
    <nav class="nav" id="site-nav" aria-label="Main">
${links}
      <a class="btn btn--sm" href="${home ? "#contact" : "/#contact"}">Start a project</a>
    </nav>
    <div class="header-actions">
      <button class="icon-btn theme-toggle" type="button" aria-label="Switch theme" aria-pressed="false">
        <svg class="icon-sun" aria-hidden="true"><use href="#i-sun"/></svg>
        <svg class="icon-moon" aria-hidden="true"><use href="#i-moon"/></svg>
      </button>
      <button class="icon-btn menu-toggle" type="button" aria-label="Open menu" aria-controls="site-nav" aria-expanded="false">
        <svg aria-hidden="true"><use href="#i-menu"/></svg>
      </button>
    </div>
  </div>
</header>`;
}

function footer() {
  const apps = data.products.map((p) => `        <li><a href="${p.url}">${esc(p.name)}</a></li>`).join("\n");
  return `<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <a class="brand" href="/" aria-label="LogicBolts home"><svg class="brand-mark" aria-hidden="true"><use href="#i-bolt"/></svg><span>Logic<b>Bolts</b></span></a>
        <p>An app studio in Chandigarh, India building mobile, web and AI products for ourselves and for clients worldwide.</p>
        <div class="socials">
          <a href="https://twitter.com/LogicBolts" target="_blank" rel="noopener" aria-label="LogicBolts on X">${icon("x")}</a>
          <a href="https://www.facebook.com/profile.php?id=100090143559858" target="_blank" rel="noopener" aria-label="LogicBolts on Facebook">${icon("fb")}</a>
          <a href="https://www.instagram.com/logicbolts/" target="_blank" rel="noopener" aria-label="LogicBolts on Instagram">${icon("ig")}</a>
          <a href="https://www.linkedin.com/in/logic-bolts-531b581ba/" target="_blank" rel="noopener" aria-label="LogicBolts on LinkedIn">${icon("in")}</a>
        </div>
      </div>
      <nav aria-label="Our apps">
        <h2>Our apps</h2>
        <ul>
${apps}
        <li><a href="/apps/">All apps</a></li>
        </ul>
      </nav>
      <nav aria-label="Company">
        <h2>Company</h2>
        <ul>
          <li><a href="/work/">Client work</a></li>
          <li><a href="/#services">Services</a></li>
          <li><a href="/#process">How we work</a></li>
          <li><a href="/#team">Team</a></li>
          <li><a href="/#contact">Contact</a></li>
        </ul>
      </nav>
      <nav aria-label="Support and legal">
        <h2>Support &amp; legal</h2>
        <ul>
          <li><a href="/apps/classmate/help.html">ClassMate+ help</a></li>
          <li><a href="/apps/pennytrailtracker/faq.html">PennyTrailTracker FAQ</a></li>
          <li><a href="/apps/petos/legal.html">Pet OS legal</a></li>
          <li><a href="/apps/bolbolo/privacy.html">BolBolo privacy</a></li>
          <li><a href="/privacy_policy.html">Privacy policy</a></li>
        </ul>
      </nav>
    </div>
    <div class="footer-bottom">
      <span>© <span data-year>${new Date().getFullYear()}</span> LogicBolts. All rights reserved.</span>
      <span>Made in Chandigarh, India</span>
    </div>
  </div>
</footer>`;
}

/* ---------------- cards ---------------- */
function storeLinks(p) {
  const out = [];
  if (p.appStore) out.push(`<a class="store-link" href="${p.appStore}" target="_blank" rel="noopener">${icon("apple")}App Store</a>`);
  if (p.playStore) out.push(`<a class="store-link" href="${p.playStore}" target="_blank" rel="noopener">${icon("play")}Google Play</a>`);
  return out.length ? `<div class="store-links">\n          ${out.join("\n          ")}\n        </div>` : "";
}

function productCard(p, i, { home = false, layout = "auto" } = {}) {
  const feature = layout === "auto" ? p.shots.length >= 2 : layout === "feature";
  const badge = p.status === "live" ? '<span class="badge badge--live">Live</span>' : '<span class="badge badge--soon">Coming soon</span>';
  const chips = p.chips.map((c) => `<span class="chip">${esc(c)}</span>`).join("");
  const features = p.features.map((f) => `<li>${icon("check")}${esc(f)}</li>`).join("\n        ");
  const notifyHref = home ? "#contact" : `/?topic=${encodeURIComponent(p.notifyTopic || "")}#contact`;
  const primary = p.status === "live"
    ? storeLinks(p)
    : `<a class="btn btn--sm" href="${notifyHref}" data-topic="${esc(p.notifyTopic)}">Notify me at launch</a>`;
  const actions = `<div class="app-card-actions">
        ${primary}
        <a class="text-link" href="${p.url}">${esc(p.linkLabel || "Learn more")} ${icon("arrow")}</a>
      </div>`;
  const top = `<div class="app-card-top">
        <img src="${p.icon}" alt="${esc(p.name)} app icon" width="60" height="60" loading="lazy">
        <div>
          <h3>${esc(p.name)}</h3>
          <div class="meta">${badge}${chips}</div>
        </div>
      </div>`;
  const body = `${top}
      <p>${esc(p.summary)}</p>
      <ul>
        ${features}
      </ul>
      ${actions}`;
  const attrs = `data-status="${p.status}" data-categories="${p.categories.join(" ").toLowerCase()}" style="--app:${p.color}"`;
  if (!feature) {
    return `<article class="app-card reveal" ${attrs}>
      ${body}
    </article>`;
  }
  const shots = p.shots.map((s) => `<img src="${s}" alt="" width="360" height="756" loading="lazy">`).join("\n        ");
  return `<article class="app-card app-card--feature reveal" ${attrs}>
    <div class="body">
      ${body}
    </div>
    <div class="shots" aria-hidden="true">
        ${shots}
    </div>
  </article>`;
}

function clientCard(c, i) {
  const chips = c.chips.map((x) => `<span class="chip">${esc(x)}</span>`).join("");
  const links = [
    c.playStore && `<a href="${c.playStore}" target="_blank" rel="noopener">Google Play ↗</a>`,
    c.appStore && `<a href="${c.appStore}" target="_blank" rel="noopener">App Store ↗</a>`,
  ].filter(Boolean).join("\n          ");
  return `<article class="work-card reveal"${delay(i)}>
      <figure><img src="${c.image}" alt="${esc(c.imageAlt)}" width="800" height="600" loading="lazy"></figure>
      <div class="body">
        <h3>${esc(c.name)}${c.nameExtra ? " " + c.nameExtra : ""}</h3>
        <div class="meta">${chips}</div>
        <p>${esc(c.summary)}</p>
        <div class="links">
          ${links}
        </div>
      </div>
    </article>`;
}

function itemListJsonLd(name) {
  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: data.products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: ORIGIN + p.url, name: p.name })),
  };
  return `<script type="application/ld+json">\n${JSON.stringify(list, null, 2)}\n</script>`;
}

function filters() {
  const cats = [...new Set(data.products.flatMap((p) => p.categories))].sort();
  const btn = (value, label, pressed = false) =>
    `<button class="filter" type="button" data-filter="${value}" aria-pressed="${pressed}">${esc(label)}</button>`;
  return `<div class="filters" role="group" aria-label="Filter apps">
    ${[btn("all", "All apps", true), btn("status:live", "Live"), btn("status:soon", "Coming soon"), ...cats.map((c) => btn("cat:" + c.toLowerCase(), c))].join("\n    ")}
  </div>`;
}

function moreApps(currentSlug) {
  const others = data.products.filter((p) => p.slug !== currentSlug);
  const cards = others.map((p) => `<a class="lb-more__card" href="${p.url}">
        <img src="${p.icon}" alt="" width="48" height="48" loading="lazy">
        <span><strong>${esc(p.name)}</strong> <em class="lb-more__status lb-more__status--${p.status}">${p.status === "live" ? "Live" : "Coming soon"}</em><br>${esc(firstSentence(p.summary))}</span>
      </a>`).join("\n      ");
  return `<link rel="stylesheet" href="/assets/css/more-apps.css">
<section class="lb-more" aria-labelledby="lb-more-title">
  <div class="lb-more__wrap">
    <h2 id="lb-more-title">More apps from <a href="/">LogicBolts</a></h2>
    <div class="lb-more__grid">
      ${cards}
    </div>
    <p class="lb-more__all"><a href="/apps/">See all LogicBolts apps →</a></p>
  </div>
</section>`;
}

/* ---------------- page → regions ---------------- */
const pages = {
  "index.html": {
    sprite: () => sprite,
    header: () => header({ home: true }),
    "home-apps": () => data.products.map((p, i) => productCard(p, i, { home: true })).join("\n"),
    "home-work": () => data.clients.map(clientCard).join("\n"),
    "home-itemlist": () => itemListJsonLd("Apps by LogicBolts"),
    footer,
  },
  "apps/index.html": {
    sprite: () => sprite,
    header: () => header({ current: "apps" }),
    filters,
    "apps-grid": () => data.products.map((p, i) => productCard(p, i, { layout: "compact" })).join("\n"),
    "apps-itemlist": () => itemListJsonLd("Apps by LogicBolts"),
    footer,
  },
  "work/index.html": {
    sprite: () => sprite,
    header: () => header({ current: "work" }),
    "work-grid": () => data.clients.map(clientCard).join("\n"),
    footer,
  },
};
// App landing pages: "More apps" is required for every product page. Pages built
// from apps/_template also use the shared sprite, header and footer; older
// hand-made app pages have their own, so those regions are optional.
const OPTIONAL = new Set(["sprite", "header", "footer"]);
const appRegions = (slug) => ({
  sprite: () => sprite,
  header: () => header({ current: "apps" }),
  "more-apps": () => moreApps(slug),
  footer,
});
for (const p of data.products) pages[`apps/${p.slug}/index.html`] = appRegions(p.slug);
pages["apps/_template/index.html"] = appRegions(null);

/* Templates write site paths as "/assets/…", "/apps/…". Pages must not depend on
   being served from the domain root (opening a file directly, or a preview under a
   sub-folder, would break), so every root-relative href/src is rewritten relative
   to the page: "/assets/x" on apps/petos/index.html becomes "../../assets/x". */
function relativize(html, file) {
  const depth = file.split("/").length - 1;
  const prefix = depth ? "../".repeat(depth) : "./";
  return html.replace(/\b(href|src)="\/(?!\/)([^"]*)"/g, (_, attr, rest) => `${attr}="${prefix}${rest}"`);
}

/* ---------------- run ---------------- */
const stale = [];
const problems = [];

for (const [file, regions] of Object.entries(pages)) {
  const path = join(ROOT, file);
  if (!existsSync(path)) { problems.push(`${file}: missing file`); continue; }
  const before = readFileSync(path, "utf8");
  let after = before;
  for (const [name, render] of Object.entries(regions)) {
    const re = new RegExp(`(<!-- build:${name} -->)[\\s\\S]*?(<!-- /build:${name} -->)`);
    if (!re.test(after)) {
      if (!(file.startsWith("apps/") && OPTIONAL.has(name))) problems.push(`${file}: no <!-- build:${name} --> region`);
      continue;
    }
    after = after.replace(re, (_, a, b) => `${a}\n${render()}\n${b}`);
  }
  after = relativize(after, file);
  if (after !== before) {
    if (CHECK) stale.push(file);
    else writeFileSync(path, after);
  }
}

/* SEO checklist for every app landing page */
const meta = (html, attr, key) => {
  const m = html.match(new RegExp(`<meta[^>]+${attr}="${key}"[^>]*content="([^"]*)"`, "i")) ||
            html.match(new RegExp(`<meta[^>]+content="([^"]*)"[^>]+${attr}="${key}"`, "i"));
  return m ? m[1] : null;
};
for (const slug of readdirSync(join(ROOT, "apps"))) {
  if (slug.startsWith("_") || slug.startsWith(".")) continue;
  const file = `apps/${slug}/index.html`;
  const path = join(ROOT, file);
  if (!existsSync(path)) continue;
  const html = readFileSync(path, "utf8");
  const fail = (msg) => problems.push(`${file}: ${msg}`);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  const desc = meta(html, "name", "description");
  const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (!title) fail("missing <title>");
  else if (title.length > 70) fail(`title is ${title.length} chars (keep ≤ 70)`);
  if (!desc) fail("missing meta description");
  else if (desc.length < 70 || desc.length > 170) fail(`meta description is ${desc.length} chars (aim for 70–170)`);
  if (canonical !== `${ORIGIN}/apps/${slug}/`) fail(`canonical should be ${ORIGIN}/apps/${slug}/`);
  for (const k of ["og:title", "og:description", "og:url", "og:image", "og:site_name"]) if (!meta(html, "property", k)) fail(`missing ${k}`);
  const ogImage = meta(html, "property", "og:image");
  if (ogImage && !ogImage.startsWith(ORIGIN + "/")) fail("og:image must be an absolute URL on " + ORIGIN);
  if (ogImage && ogImage.startsWith(ORIGIN + "/") && !existsSync(join(ROOT, ogImage.slice(ORIGIN.length)))) fail(`og:image file not found: ${ogImage}`);
  if (!meta(html, "name", "twitter:card")) fail("missing twitter:card");
  if (!meta(html, "name", "theme-color")) fail("missing theme-color");
  if (!/<link rel="icon"/.test(html)) fail("missing favicon link");
  if (!/"@type":\s*"(SoftwareApplication|MobileApplication)"/.test(html)) fail("missing SoftwareApplication JSON-LD");
  const product = data.products.find((p) => p.slug === slug);
  if (!product) fail("not listed in data/projects.json");
  else if (product.appStore && !meta(html, "name", "apple-itunes-app")) fail("live on the App Store but missing apple-itunes-app meta (Smart App Banner)");
  if (product && !html.includes("<!-- build:more-apps -->")) fail("missing <!-- build:more-apps --> region");
}

if (CHECK) {
  stale.forEach((f) => problems.push(`${f}: generated regions are out of date (run node tools/build.mjs)`));
  if (problems.length) {
    console.error("Build check failed:\n  - " + problems.join("\n  - "));
    process.exit(1);
  }
  console.log(`Build check passed: ${Object.keys(pages).length} pages in sync, app pages meet the SEO checklist.`);
} else {
  if (problems.length) console.warn("Warnings:\n  - " + problems.join("\n  - "));
  execFileSync(process.execPath, [join(ROOT, "tools/sitemap.mjs")], { stdio: "inherit" });
  console.log("Build done.");
}
