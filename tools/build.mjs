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

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://www.logicbolts.si";
const CHECK = process.argv.includes("--check");
const data = JSON.parse(readFileSync(join(ROOT, "data/projects.json"), "utf8"));
const { services } = JSON.parse(readFileSync(join(ROOT, "data/services.json"), "utf8"));
const company = JSON.parse(readFileSync(join(ROOT, "data/company.json"), "utf8"));
const ai = JSON.parse(readFileSync(join(ROOT, "data/ai-workflow.json"), "utf8"));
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
    ["services", "Services", home ? "#services" : "/services/"],
    ["ai", "How we build", "/ai-development/"],
    ["about", "About", "/about/"],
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
      <a class="btn btn--sm" href="${home ? "#contact" : "/contact/"}"${current === "contact" ? ' aria-current="page"' : ""}>Start a project</a>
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
          <li><a href="/about/">About us</a></li>
          <li><a href="/about/#process">How we work</a></li>
          <li><a href="/ai-development/">How we build with AI</a></li>
          <li><a href="/contact/">Contact</a></li>
        </ul>
      </nav>
      <nav aria-label="Services">
        <h2>Services</h2>
        <ul>
${services.map((s) => `          <li><a href="/services/${s.slug}/">${esc(s.name)}</a></li>`).join("\n")}
        </ul>
      </nav>
      <nav aria-label="Support and legal">
        <h2>Support &amp; legal</h2>
        <ul>
          <li><a href="/apps/classmate/help.html">ClassMate+ help</a></li>
          <li><a href="/apps/pennytrailtracker/faq.html">PennyTrailTracker FAQ</a></li>
          <li><a href="/apps/petos/legal.html">Pet OS legal</a></li>
          <li><a href="/apps/bolbolo/privacy.html">BolBolo privacy</a></li>
          <li><a href="/apps/kalmdew/support.html">Kalmdew support</a></li>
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
  const notifyHref = home ? "#contact" : `/contact/?topic=${encodeURIComponent(p.notifyTopic || "")}`;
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

/* ---------------- shared blocks ---------------- */
function serviceCards() {
  return services.map((s, i) => `<article class="service reveal"${i ? ` style="--d:${(i * 0.06).toFixed(2)}s"` : ""}>
    <div class="service-icon">${icon(s.icon)}</div>
    <h3><a class="stretched" href="/services/${s.slug}/">${esc(s.name)}</a></h3>
    <p>${esc(s.card)}</p>
    <span class="service-more">Learn more ${icon("arrow")}</span>
  </article>`).join("\n");
}

function processList() {
  return company.process.map(([h, p], i) => `<li class="reveal"${i ? ` style="--d:${(i * 0.06).toFixed(2)}s"` : ""}><span class="dot" aria-hidden="true"></span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("\n");
}

function testimonials() {
  return company.testimonials.map((t) => `<figure class="quote">
    <svg class="mark" aria-hidden="true"><use href="#i-quote"/></svg>
    <blockquote>${esc(t.text)}</blockquote>
    <figcaption><span class="stars" aria-hidden="true">★★★★★</span> ${esc(t.source)}</figcaption>
  </figure>`).join("\n");
}

function teamGrid() {
  return company.team.map((m, i) => `<article class="member reveal"${i ? ` style="--d:${(i * 0.05).toFixed(2)}s"` : ""}><img src="${m.avatar}" alt="Illustrated avatar of ${esc(m.name)}" width="112" height="112" loading="lazy"><h3>${esc(m.name)}</h3><p>${esc(m.role)}</p><span class="chip yrs">${esc(m.years)} years</span></article>`).join("\n");
}

function contactBlock() {
  const topics = ["A new mobile app", "A website or web app", "AI features for my product", "Marketing and growth",
    ...data.products.filter((p) => p.status === "soon" && p.notifyTopic).map((p) => p.notifyTopic), "Something else"];
  return `<div class="grid contact-grid">
  <div class="reveal">
    <p class="eyebrow">Contact</p>
    <h2 id="contact-title">Let's talk</h2>
    <p class="muted">Questions about a project, one of our apps, or working together? Reach us any way you like.</p>
    <ul class="contact-list">
      <li><span class="ic">${icon("mail")}</span><div><small>Email</small><a href="mailto:logicbolts@gmail.com">logicbolts@gmail.com</a></div></li>
      <li><span class="ic">${icon("phone")}</span><div><small>Phone</small><a href="tel:+919520378648">+91 95203 78648</a></div></li>
      <li><span class="ic">${icon("chat")}</span><div><small>WhatsApp</small><a href="https://wa.me/919520378648" target="_blank" rel="noopener">Message us</a></div></li>
      <li><span class="ic">${icon("pin")}</span><div><small>Studio</small><span class="v">Chandigarh, India</span></div></li>
    </ul>
  </div>

  <form class="form reveal" id="contact-form" action="https://formsubmit.co/ajax/logicbolts@gmail.com" method="post" style="--d:.08s">
    <input type="hidden" name="_subject" value="New enquiry from logicbolts.si">
    <input type="hidden" name="_template" value="table">
    <input type="hidden" name="_captcha" value="false">
    <div class="hp" aria-hidden="true"><label for="f-honey">Leave this empty</label><input type="text" id="f-honey" name="_honey" tabindex="-1" autocomplete="off"></div>
    <div class="form-row">
      <div class="field"><label for="f-name">Your name</label><input id="f-name" name="name" type="text" autocomplete="name" required minlength="2"></div>
      <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
    </div>
    <div class="field">
      <label for="f-topic">What can we help with?</label>
      <select id="f-topic" name="topic">
${topics.map((t) => `        <option>${esc(t)}</option>`).join("\n")}
      </select>
    </div>
    <div class="field"><label for="f-message">Message</label><textarea id="f-message" name="message" required minlength="10" placeholder="A few lines about your idea, timeline and budget"></textarea></div>
    <button class="btn" type="submit">Send message ${icon("arrow")}</button>
    <p class="form-status" role="status" aria-live="polite"></p>
    <p class="form-note">We only use your details to reply to you.</p>
  </form>
</div>`;
}

/* ---------------- fully generated pages ---------------- */
function pageShell({ title, description, path, crumbs, jsonld = [], body, current }) {
  const crumbLd = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [["Home", "/"], ...crumbs].map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: ORIGIN + p })),
  };
  const ld = [crumbLd, ...jsonld].map((o) => `  <script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n  </script>`).join("\n");
  const crumbNav = [`<a href="/">Home</a>`, ...crumbs.map(([name, p], i) =>
    i === crumbs.length - 1 ? `<span aria-current="page">${esc(name)}</span>` : `<a href="${p}">${esc(name)}</a>`)]
    .join(' <span aria-hidden="true">/</span> ');
  return `<!DOCTYPE html>
<!-- Generated by tools/build.mjs from data/*.json. Do not edit by hand. -->
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <link rel="canonical" href="${ORIGIN}${path}">
  <meta name="theme-color" content="#0a1d55">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="LogicBolts">
  <meta property="og:locale" content="en_IN">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${ORIGIN}${path}">
  <meta property="og:image" content="${ORIGIN}/assets/img/og/logicbolts.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@LogicBolts">
  <link rel="icon" href="/assets/img/favicon-32.png" sizes="32x32">
  <link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
  <link rel="stylesheet" href="/assets/css/site.css">
  <script>
    (function () {
      document.documentElement.classList.add("js");
      try { var t = localStorage.getItem("lb-theme"); if (t === "dark" || t === "light") document.documentElement.dataset.theme = t; } catch (e) {}
    })();
  </script>
  <script src="/assets/js/site.js" defer></script>
${ld}
</head>
<body class="has-hero">
${sprite}

${header({ current })}

<main id="main">
${body.replace("{{CRUMBS}}", `<nav class="crumbs" aria-label="Breadcrumb">${crumbNav}</nav>`)}
</main>

${footer()}

<a class="to-top" href="#main" aria-label="Back to top">${icon("up")}</a>
</body>
</html>
`;
}

const ctaBand = (h, p, href = "/contact/", label = "Start a project") => `<section class="section">
  <div class="wrap">
    <div class="cta-band reveal">
      <div>
        <h2>${h}</h2>
        <p>${p}</p>
      </div>
      <a class="btn" href="${href}">${label} ${icon("arrow")}</a>
    </div>
  </div>
</section>`;

function servicePage(s) {
  const related = s.related.map((slug) => data.products.find((p) => p.slug === slug)).filter(Boolean);
  const others = services.filter((x) => x.slug !== s.slug);
  const body = `<section class="hero hero--page" aria-labelledby="page-title">
  <div class="wrap">
    {{CRUMBS}}
    <p class="eyebrow">${esc(s.name)}</p>
    <h1 id="page-title">${esc(s.headline)}</h1>
    <p class="hero-lede">${esc(s.lede)}</p>
    <div class="hero-ctas" style="margin:28px 0 0">
      <a class="btn" href="/contact/">Start a project ${icon("arrow")}</a>
      <a class="btn btn--ghost" href="/work/">See our work</a>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="offer-title">
  <div class="wrap">
    <div class="section-head reveal">
      <p class="eyebrow">What we offer</p>
      <h2 id="offer-title">How we can help</h2>
    </div>
    <div class="grid services-grid services-grid--3">
${s.offer.map(([ic, h, p], i) => `      <article class="service reveal"${i % 3 ? ` style="--d:${((i % 3) * 0.06).toFixed(2)}s"` : ""}><div class="service-icon">${icon(ic)}</div><h3>${esc(h)}</h3><p>${esc(p)}</p></article>`).join("\n")}
    </div>
    <div class="tools reveal">
      <h3>Tools we use</h3>
      <ul>${s.tools.map((t) => `<li class="chip">${esc(t)}</li>`).join("")}</ul>
    </div>
  </div>
</section>

<section class="section section--alt" aria-labelledby="process-title">
  <div class="wrap">
    <div class="section-head section-head--center reveal">
      <p class="eyebrow">How we work</p>
      <h2 id="process-title">A clear path from first call to launch</h2>
    </div>
    <ol class="process">
${processList()}
    </ol>
  </div>
</section>

${related.length ? `<section class="section" aria-labelledby="related-title">
  <div class="wrap">
    <div class="section-head reveal">
      <p class="eyebrow">Proof</p>
      <h2 id="related-title">Built by the same team</h2>
      <p>Our own apps use exactly the skills on this page.</p>
    </div>
    <div class="grid apps-grid apps-grid--hub">
${related.map((p, i) => productCard(p, i, { layout: "compact" })).join("\n")}
    </div>
  </div>
</section>
` : ""}
<section class="section section--alt" aria-labelledby="faq-title">
  <div class="wrap">
    <div class="section-head section-head--center reveal">
      <p class="eyebrow">FAQ</p>
      <h2 id="faq-title">Questions, answered</h2>
    </div>
    <div class="faq">
${s.faq.map(([q, a]) => `      <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n")}
    </div>
  </div>
</section>

<section class="section" aria-labelledby="more-services-title">
  <div class="wrap">
    <div class="section-head reveal">
      <p class="eyebrow">More services</p>
      <h2 id="more-services-title">Everything else we do</h2>
    </div>
    <div class="grid services-grid services-grid--3">
${others.map((o, i) => `      <article class="service reveal"${i ? ` style="--d:${(i * 0.06).toFixed(2)}s"` : ""}><div class="service-icon">${icon(o.icon)}</div><h3><a class="stretched" href="/services/${o.slug}/">${esc(o.name)}</a></h3><p>${esc(o.card)}</p><span class="service-more">Learn more ${icon("arrow")}</span></article>`).join("\n")}
    </div>
  </div>
</section>

${ctaBand("Ready to start?", "Tell us what you're building. We reply within one working day.")}`;

  return pageShell({
    title: s.title,
    description: s.description,
    path: `/services/${s.slug}/`,
    crumbs: [["Services", "/services/"], [s.name.replace(/&amp;/g, "&"), `/services/${s.slug}/`]],
    current: "services",
    jsonld: [
      {
        "@context": "https://schema.org", "@type": "Service",
        name: s.name, serviceType: s.name, description: s.description, url: `${ORIGIN}/services/${s.slug}/`,
        areaServed: "Worldwide",
        provider: { "@type": "Organization", name: "LogicBolts", url: ORIGIN + "/",
          address: { "@type": "PostalAddress", addressLocality: "Chandigarh", addressCountry: "IN" } },
      },
      {
        "@context": "https://schema.org", "@type": "FAQPage",
        mainEntity: s.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    ],
    body,
  });
}

/* ---------------- AI workflow ---------------- */
function aiToolCards() {
  return ai.tools.map((t, i) => `<article class="tool-card reveal"${i ? ` style="--d:${(i * 0.06).toFixed(2)}s"` : ""}>
    <div class="tool-card__head">
      <span class="service-icon">${icon(t.icon)}</span>
      <div><h3>${esc(t.name)}</h3><p class="tool-card__maker">by ${esc(t.maker)}</p></div>
    </div>
    <p class="tool-card__models">${icon("ai")}${esc(t.models)}</p>
    <p>${esc(t.summary)}</p>
    <ul>${t.uses.map((u) => `<li>${icon("check")}${esc(u)}</li>`).join("")}</ul>
  </article>`).join("\n");
}

function aiTeaser() {
  const chips = ai.stages.map((st) => `<li>${icon(st.icon)}${esc(st.name)}</li>`).join("");
  return `<div class="ai-teaser reveal">
  <div class="ai-teaser__text">
    <p class="eyebrow">How we build</p>
    <h2 id="ai-teaser-title">AI-powered from design to deployment</h2>
    <p>We pair AI coding agents (${ai.tools.map((t) => esc(t.name)).join(", ").replace(/, ([^,]*)$/, " and $1")}) with the right AI model for each job, and our engineers review every change.</p>
    <ul class="ai-teaser__stages">${chips}</ul>
    <a class="btn" href="/ai-development/">See our AI workflow ${icon("arrow")}</a>
  </div>
  <div class="ai-teaser__tools" aria-hidden="true">
    ${ai.tools.map((t) => `<div class="ai-chip"><span class="service-icon">${icon(t.icon)}</span><span><strong>${esc(t.name)}</strong><small>${esc(t.models)}</small></span></div>`).join("\n    ")}
  </div>
</div>`;
}

function aiPage() {
  const stages = ai.stages.map((st, i) => `<li class="stage reveal">
      <div class="stage__marker"><span class="stage__num">${String(i + 1).padStart(2, "0")}</span><span class="service-icon">${icon(st.icon)}</span></div>
      <div class="stage__body">
        <h3>${esc(st.name)}</h3>
        <div class="stage__cols">
          <div class="stage__col stage__col--ai"><h4>${icon("ai")}AI agents</h4><p>${esc(st.ai)}</p></div>
          <div class="stage__col stage__col--human"><h4>${icon("user")}Our engineers</h4><p>${esc(st.human)}</p></div>
        </div>
        <p class="stage__output">${icon("check")}<span><strong>You get:</strong> ${esc(st.output)}</span></p>
      </div>
    </li>`).join("\n    ");
  const rows = ai.models.map(([task, kind, ex]) => `<tr><th scope="row">${esc(task)}</th><td>${esc(kind)}</td><td>${esc(ex)}</td></tr>`).join("\n          ");
  const body = `<section class="hero hero--page" aria-labelledby="page-title">
  <div class="wrap">
    {{CRUMBS}}
    <p class="eyebrow">How we build</p>
    <h1 id="page-title">${esc(ai.headline)}</h1>
    <p class="hero-lede">${esc(ai.lede)}</p>
    <ul class="hero-pills">${ai.tools.map((t) => `<li>${icon(t.icon)}${esc(t.name)}</li>`).join("")}<li>${icon("user")}Human review</li></ul>
  </div>
</section>

<section class="section" aria-labelledby="tools-title">
  <div class="wrap">
    <div class="section-head reveal">
      <p class="eyebrow">Our AI toolkit</p>
      <h2 id="tools-title">Three agents, each with a job</h2>
      <p>We don't bet on a single AI. Each agent has strengths, so we use them side by side.</p>
    </div>
    <div class="grid tools-grid">
${aiToolCards()}
    </div>
  </div>
</section>

<section class="section section--alt" aria-labelledby="models-title">
  <div class="wrap">
    <div class="section-head reveal">
      <p class="eyebrow">Different models for different jobs</p>
      <h2 id="models-title">The right model for every task</h2>
      <p>Bigger isn't always better. We pick models by how hard the task is, how fast it needs to be, and whether it involves images.</p>
    </div>
    <div class="model-table reveal">
      <table>
        <thead><tr><th scope="col">Task</th><th scope="col">Kind of model</th><th scope="col">Examples</th></tr></thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="stages-title">
  <div class="wrap">
    <div class="section-head reveal">
      <p class="eyebrow">End to end</p>
      <h2 id="stages-title">From design to deployment, step by step</h2>
      <p>What the AI agents do at each stage, what our engineers do, and what you get.</p>
    </div>
    <ol class="stages">
    ${stages}
    </ol>
  </div>
</section>

<section class="section section--alt" aria-labelledby="guard-title">
  <div class="wrap">
    <div class="section-head section-head--center reveal">
      <p class="eyebrow">Guardrails</p>
      <h2 id="guard-title">Fast, but never careless</h2>
    </div>
    <div class="grid services-grid">
${ai.guardrails.map(([h, p], i) => `      <article class="service reveal"${i ? ` style="--d:${(i * 0.06).toFixed(2)}s"` : ""}><div class="service-icon">${icon("shield")}</div><h3>${esc(h)}</h3><p>${esc(p)}</p></article>`).join("\n")}
    </div>
  </div>
</section>

<section class="section" aria-labelledby="proof-title">
  <div class="wrap">
    <div class="proof-band reveal">
      <span class="service-icon">${icon("rocket")}</span>
      <div>
        <h2 id="proof-title">${esc(ai.proof.heading)}</h2>
        <p>${esc(ai.proof.text)}</p>
      </div>
    </div>
  </div>
</section>

<section class="section section--alt" aria-labelledby="faq-title">
  <div class="wrap">
    <div class="section-head section-head--center reveal">
      <p class="eyebrow">FAQ</p>
      <h2 id="faq-title">Questions about AI in our work</h2>
    </div>
    <div class="faq">
${ai.faq.map(([q, a]) => `      <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n")}
    </div>
    <p class="fine-print">Claude Code is a product of Anthropic, Codex of OpenAI and Antigravity of Google. Named for description only; LogicBolts is not affiliated with these companies.</p>
  </div>
</section>

${ctaBand("Want an AI-powered team on your app?", "Tell us what you're building. We reply within one working day.")}`;

  return pageShell({
    title: ai.title,
    description: ai.description,
    path: "/ai-development/",
    crumbs: [["How we build", "/ai-development/"]],
    current: "ai",
    jsonld: [
      {
        "@context": "https://schema.org", "@type": "HowTo",
        name: "How LogicBolts builds apps with AI",
        description: ai.description,
        tool: ai.tools.map((t) => ({ "@type": "HowToTool", name: t.name })),
        step: ai.stages.map((st, i) => ({ "@type": "HowToStep", position: i + 1, name: st.name, text: `${st.ai} ${st.human}` })),
      },
      {
        "@context": "https://schema.org", "@type": "FAQPage",
        mainEntity: ai.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    ],
    body,
  });
}

const generated = Object.fromEntries(services.map((s) => [`services/${s.slug}/index.html`, () => servicePage(s)]));
generated["ai-development/index.html"] = aiPage;

/* ---------------- page → regions ---------------- */
const pages = {
  "index.html": {
    sprite: () => sprite,
    header: () => header({ home: true }),
    "home-apps": () => data.products.map((p, i) => productCard(p, i, { home: true })).join("\n"),
    "home-work": () => data.clients.map(clientCard).join("\n"),
    "home-itemlist": () => itemListJsonLd("Apps by LogicBolts"),
    "home-services": serviceCards,
    process: processList,
    testimonials,
    team: teamGrid,
    "contact-block": contactBlock,
    "ai-teaser": aiTeaser,
    footer,
  },
  "services/index.html": {
    sprite: () => sprite,
    header: () => header({ current: "services" }),
    "services-cards": serviceCards,
    process: processList,
    footer,
  },
  "about/index.html": {
    sprite: () => sprite,
    header: () => header({ current: "about" }),
    process: processList,
    testimonials,
    team: teamGrid,
    footer,
  },
  "contact/index.html": {
    sprite: () => sprite,
    header: () => header({ current: "contact" }),
    "contact-block": contactBlock,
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
// Other pages in an app folder (privacy, terms, support) that opt in with a
// <!-- build:header --> region get the shared sprite, header and footer too.
for (const p of data.products) {
  const dir = join(ROOT, "apps", p.slug);
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".html") || f === "index.html") continue;
    if (!readFileSync(join(dir, f), "utf8").includes("<!-- build:header -->")) continue;
    pages[`apps/${p.slug}/${f}`] = { sprite: () => sprite, header: () => header({ current: "apps" }), footer };
  }
}
pages["apps/_template/index.html"] = appRegions(null);

/* Templates write site paths as "/assets/…", "/apps/…". Pages must not depend on
   being served from the domain root (opening a file directly, or a preview under a
   sub-folder, would break), so every root-relative href/src is rewritten relative
   to the page: "/assets/x" on apps/petos/index.html becomes "../../assets/x". */
function relativize(html, file) {
  const depth = file.split("/").length - 1;
  const prefix = depth ? "../".repeat(depth) : "./";
  return versionAssets(html.replace(/\b(href|src)="\/(?!\/)([^"]*)"/g, (_, attr, rest) => `${attr}="${prefix}${rest}"`));
}

/* Cache busting: the host caches CSS/JS for hours, so a deploy could pair new HTML
   with an old stylesheet. Each shared asset link gets ?v=<content hash>, which
   changes whenever the file changes, forcing browsers to fetch the new version. */
const VERSIONED = ["assets/css/site.css", "assets/js/site.js", "assets/css/more-apps.css"];
const assetHash = Object.fromEntries(VERSIONED.map((p) =>
  [p, createHash("sha256").update(readFileSync(join(ROOT, p))).digest("hex").slice(0, 10)]));
function versionAssets(html) {
  return html.replace(/\b(href|src)="((?:\.\.\/)+|\.\/)(assets\/(?:css|js)\/[\w.-]+\.(?:css|js))(?:\?v=[\w]+)?"/g,
    (m, attr, pre, path) => (assetHash[path] ? `${attr}="${pre}${path}?v=${assetHash[path]}"` : m));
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

/* Fully generated pages (services/<slug>/) */
for (const [file, render] of Object.entries(generated)) {
  const path = join(ROOT, file);
  const out = relativize(render(), file);
  const before = existsSync(path) ? readFileSync(path, "utf8") : null;
  if (out !== before) {
    if (CHECK) stale.push(file);
    else { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, out); }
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
  console.log(`Build check passed: ${Object.keys(pages).length + Object.keys(generated).length} pages in sync, app pages meet the SEO checklist.`);
} else {
  if (problems.length) console.warn("Warnings:\n  - " + problems.join("\n  - "));
  execFileSync(process.execPath, [join(ROOT, "tools/sitemap.mjs")], { stdio: "inherit" });
  console.log("Build done.");
}
