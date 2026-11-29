# LogicBolts website revamp plan

Branch: `feature/site-revamp` (from `main` @ `9366a0e`)
Hosting: GitHub Pages (`CNAME` → `www.logicbolts.si`, `.nojekyll`), deploys from `main`.
Goal: a modern, fast, engaging studio site that ranks well, shows LogicBolts' own apps and client work, and gives every new app a consistent landing page.

---

## 0. Decisions (confirmed 2026-11-29)

| Topic | Decision | What it changes |
|---|---|---|
| Domain | **`www.logicbolts.si` is the only, final domain** | All canonicals, OG URLs, JSON-LD and sitemap use it. The `logicbolts.in` blog link and `@logicbolts.com` address come off the home page |
| Older apps (2048, CalcGenie, EduPlayLand, NoteGem, RoutineRhythm) | Not approved on the stores, so **not shown** anywhere | Their root `privacy_policy_*.html` files stay in place (review may still need them) but are left out of the sitemap |
| Services | **Replace Blockchain with AI features and integrations** | Services: Mobile apps, Web, AI features, Digital marketing |
| Enquiries | Go to **logicbolts@gmail.com** | Contact form posts through FormSubmit (no account, no backend). The first submission sends an activation email to that inbox, which must be confirmed once. Afterwards, swap the address in the form for FormSubmit's random alias so the Gmail address isn't in the page source |
| Team | **Illustrated avatars only** | No photos; first names and roles as today |
| Stats strip | Only numbers that can be checked | 2 apps live (ClassMate+ on both stores, PennyTrailTracker on Play), 2 launching soon, 5 client apps shipped, clients in 4 countries (Malaysia, Thailand, Canada, India), 9+ years' experience. No download or rating counts until real figures exist |
| Coming soon | **Yes** | Pet OS and BolBolo (their pages already say "Coming soon") get a "Coming soon" badge and a notify CTA |

Project lineup on the new site:
- **Live:** ClassMate+, PennyTrailTracker
- **Coming soon:** Pet OS, BolBolo
- **Client work:** Boost App Malaysia, Friendspire, Hungry Hub, MYKiDDO, Sikh Diary

---

## 1. Where the site stands today (audit)

### Home page (`index.html`)
It's still the 2023 BootstrapMade "Reveal" template with jQuery, Bootstrap 4, Owl Carousel, WOW.js, Superfish and Magnific Popup (`lib/` is 2.8 MB).

| # | Problem | Where | Impact |
|---|---|---|---|
| 1 | `<title>LogicBolts</title>`; meta description and keywords are empty | `index.html:6-9` | Weak search snippet, low click-through |
| 2 | No Open Graph, Twitter card, canonical or JSON-LD | `<head>` | Plain link previews on WhatsApp, LinkedIn and X; no brand knowledge panel |
| 3 | No `robots.txt` or root `sitemap.xml`; only ClassMate+ has a sitemap | repo root | Google finds new app pages slowly or not at all |
| 4 | The new apps (ClassMate+, Pet OS, BolBolo, PennyTrailTracker) aren't linked from the home page | `#portfolio` | Orphan pages get no internal link equity, and visitors never see the products |
| 5 | Wrong link targets: `mailto:contact@example.com`, `mailto:info@example.com`, `tel:+155895548855` while the text shows the real values | `index.html:53, 563, 571` | Visitors' email and call taps go to the wrong place |
| 6 | The contact form has `action=" "` and does nothing; `method="post "`, `type="email "` and `type="submit "` have trailing spaces, so browsers treat them as invalid | `index.html:585-605` | Leads are lost silently |
| 7 | Trailing spaces inside many attribute values (`target="_blank "`, `id="footer "`, script `src`s) | footer and scripts | Broken styling hooks and CSS selectors; invalid HTML |
| 8 | Placeholder copy: "Call To Action" heading and button pointing to `#` | `index.html:421-427` | Looks unfinished |
| 9 | Template credit "Designed by BootstrapMade"; Lorem text in the commented-out Clients block | footer | Looks unprofessional |
| 10 | Images are 90–440 KB JPEGs with no `alt`, `width`/`height`, `loading="lazy"` or WebP/AVIF | `img/` | Slow LCP, layout shift (CLS), accessibility failures |
| 11 | Three Google Font families, render-blocking CSS, a full Google Maps iframe | `<head>`, `#contact` | Slow first paint on mobile |
| 12 | The single `<h1>` is the logo text; section headings are `h2` inside `h2` overlays | header, portfolio | Muddy heading outline for SEO and screen readers |
| 13 | Three domains in play: site `logicbolts.si`, email `@logicbolts.com`, blog `logicbolts.in`; LinkedIn is a personal `/in/` profile | header, footer | Splits brand authority across domains |
| 14 | `.DS_Store` files are tracked | repo | Noise in every diff |

### App pages (`apps/`)
| App | State | Gaps |
|---|---|---|
| **Pet OS** `apps/petos/` | Full landing page, canonical, OG, Twitter, JSON-LD, WebP screenshots, legal set | Reference quality. Not linked from home |
| **BolBolo** `apps/bolbolo/` | Landing page + legal | No canonical; `og:image` is relative (must be absolute); no JSON-LD or Twitter card |
| **ClassMate+** `apps/classmate/` | Promo page, help centre, FAQ, sitemap, JSON-LD | Older copies live in `/helptopics/` (duplicate content) |
| **PennyTrailTracker** `apps/pennytrailtracker/` | Support hub only | No marketing landing, store badges, canonical, OG or screenshots |
| Older apps: 2048, CalcGenie, EduPlayLand, NoteGem, RoutineRhythm | Only root `privacy_policy_*.html` files | No landing pages; unclear if still on the stores |

### Things that must not break
- `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json` (Pet OS universal and app links), plus `apps/petos/join.html` and `apps/petos/invite.html`.
- **Every privacy, terms and support URL that App Store Connect or Play Console points to**: root `privacy_policy*.html`, `helptopics/*`, and the `apps/*/` legal pages. Apps get rejected or delisted if these 404. These paths stay where they are; at most they get a restyle or a canonical tag.

---

## 2. Approach and stack

**Recommendation: stay static on GitHub Pages, drop the jQuery template, and use hand-written semantic HTML, modern CSS and a little vanilla JS.** No framework, so nothing changes about how deploys work.

- One shared design system, `assets/css/site.css`: CSS custom properties, fluid `clamp()` type, container queries, a dark theme through `prefers-color-scheme` plus a toggle.
- Small vanilla JS modules, `assets/js/`: nav, theme toggle, scroll reveal through `IntersectionObserver`, project filter, contact form. About 10 KB in total, loaded with `defer`.
- One source of truth for projects: `data/projects.json`. A Node script with no dependencies, `tools/build.mjs`, reads it and:
  1. writes the project cards **into the HTML at build time**, so crawlers see real content rather than JS-rendered cards;
  2. regenerates `sitemap.xml` from the HTML files, with `lastmod` taken from git;
  3. checks every app has the required SEO tags (see §6).
  The generated files are committed, so GitHub Pages serves them as-is with no Actions build needed. A GitHub Action can run `node tools/build.mjs --check` on PRs to catch drift.
- Self-host one variable font (for example Inter or Plus Jakarta Sans as `woff2`, preloaded) instead of three Google Fonts.
- Remove `lib/` once nothing references it. The legacy policy pages keep their own minimal CSS.

*Alternative if the site grows into a large blog:* Astro static output deployed to Pages via Actions. Not needed now; the plan keeps file paths compatible so that move stays easy later.

---

## 3. Information architecture

```
/                         Home: studio pitch, featured apps, client work, services, contact
/apps/                    NEW products hub: all LogicBolts apps, filterable (Education, Health, Finance, Games, Utilities)
/apps/<slug>/             One landing page per app (existing + new ones, same template)
/work/                    NEW client portfolio: Boost, Friendspire, Hungry Hub, MYKiDDO, Sikh Diary
/work/<slug>/             Optional case studies (problem → what we built → results)
/services/                NEW overview + one page per service (Mobile apps, Flutter, Web, AI features, Digital marketing)
/about/                   Story, team, process, tech stack
/contact/                 Working form + email, phone, WhatsApp
/blog → logicbolts.in     Keep external for now (see open question 1)
/privacy_policy*.html, /helptopics/*   Untouched URLs (store-linked)
/404.html                 NEW branded 404 with links to apps and contact
```

Navigation: Apps · Work · Services · About · Blog · **Contact** (button). The footer repeats every app and every policy link, which also builds internal links.

---

## 4. Visual design and engagement

**Direction:** a confident product studio. Dark hero, bright accent, real app screenshots in device frames. Less stock photography, more product.

- **Design tokens:** brand colours (keep the existing LogicBolts blue as primary, add one accent), neutrals, radius, shadow and spacing scale. Light and dark variants, all text meeting WCAG AA contrast.
- **Hero:** headline built around the outcome ("We design and build apps people keep using"), a short subline, two CTAs (*See our apps* / *Start a project*), and a floating stack of phone mockups from Pet OS, ClassMate+ and BolBolo with gentle parallax. This replaces the 5-image carousel.
- **Proof strip:** animated counters such as "9 apps shipped", "5+ client launches" and "4.x★ average rating" (real numbers only), plus store badges.
- **Featured apps:** large alternating cards with screenshot, one-line value, category chip, platform badges and a "View app →" link to the landing page. Newest first, with a "New" ribbon on recent launches.
- **Client work:** a bento grid with hover reveal and outbound store links; a case-study link where one exists.
- **Services:** four or five cards with SVG icons (no icon-font dependency), each linking to its own service page.
- **Process timeline:** Discover → Design → Build → Launch → Grow, revealed as you scroll.
- **Testimonials:** keep the five Upwork quotes, with name, role and country where permitted, in a CSS scroll-snap slider with no library.
- **Team:** real photos or illustrated avatars, roles and years, LinkedIn links.
- **Final CTA band** + contact form.
- **Motion:** CSS scroll-driven animations and the View Transitions API, progressive enhancement only. Everything respects `prefers-reduced-motion`. No animation library.
- **Micro-interactions:** button hover and press states, card tilt on pointer devices, copy-email-to-clipboard, a sticky header that shrinks on scroll.

Deliverable before coding: a mockup of the home page and the app landing template (Stitch or a static HTML prototype) for sign-off.

---

## 5. Showcasing projects (recent + existing)

`data/projects.json` drives the home page, `/apps/`, `/work/`, the footer and the sitemap:

```json
{
  "slug": "petos",
  "type": "product",            // product | client
  "name": "Pet OS",
  "tagline": "Senior pet care, simplified",
  "category": ["Health", "Family"],
  "platforms": ["ios", "android"],
  "status": "live",             // live | beta | coming-soon | retired
  "launched": "2026-10",
  "featured": true,
  "url": "/apps/petos/",
  "appStore": "https://apps.apple.com/...",
  "playStore": "https://play.google.com/...",
  "icon": "/apps/petos/assets/icon-192.png",
  "hero": "/apps/petos/assets/screens/phone-home-dashboard.webp",
  "rating": null
}
```

Initial content:
- **Live products:** ClassMate+, PennyTrailTracker.
- **Coming soon:** Pet OS, BolBolo.
- **Client work:** Boost App Malaysia, Friendspire, Sikh Diary, Hungry Hub, MYKiDDO.
- The unapproved older apps are not shown (§0).

**Adding a new app later:** copy `apps/_template/`, fill in its content, add one entry to `projects.json`, run `node tools/build.mjs`, and the home page, `/apps/`, footer and sitemap update together.

---

## 6. App landing page standard (`apps/_template/`)

Based on Pet OS, the strongest existing page. Every app page must have:

**Content blocks:** hero (icon, name, value line, store badges, device mockup) → 3–6 feature sections with screenshots → "How it works" → privacy and trust (no ads, data handling) → FAQ → final download CTA → footer with support, privacy, terms and "More apps by LogicBolts".

**Head checklist** (the build script enforces it):
- Unique `<title>` (≤ 60 chars) and `meta description` (140–160 chars) containing the main keyword ("student homework planner", "senior pet care app", and so on)
- `<link rel="canonical">` with an absolute URL
- OG and Twitter tags with an **absolute** 1200×630 `og:image` made for the app
- `<meta name="apple-itunes-app" content="app-id=…">` (Smart App Banner on iOS Safari)
- JSON-LD: `MobileApplication` (name, operatingSystem, applicationCategory, offers, aggregateRating only if real), `BreadcrumbList`, `FAQPage` when there's a FAQ, `Organization` reference
- Favicon, apple-touch-icon, `theme-color`
- Images in WebP/AVIF with `width`/`height`; hero `fetchpriority="high"`, the rest `loading="lazy"`

**Fixes to existing pages:**
- BolBolo: add canonical, absolute `og:image`, Twitter card and `MobileApplication` JSON-LD.
- PennyTrailTracker: add a marketing landing at `apps/pennytrailtracker/index.html` and move the support hub to `support.html`, with a link to it. Check first whether the app's store listing points to `/apps/pennytrailtracker/` as its support URL; if it does, keep the hub at that URL and put the landing at `/apps/pennytrailtracker/app.html`.
- ClassMate+: add `<link rel="canonical">` on the old `/helptopics/*` pages pointing at the `apps/classmate/` equivalents, keeping the files in place.
- All apps: a shared "More from LogicBolts" strip for cross-promotion.

---

## 7. SEO plan

### Technical
- `robots.txt` with `Sitemap: https://www.logicbolts.si/sitemap.xml`.
- Root `sitemap.xml` as a sitemap index, or one flat file covering everything including `apps/classmate/sitemap.xml`.
- Canonical on every page; one `<h1>` per page; a logical `h2`/`h3` outline.
- `404.html`.
- Valid HTML (fix all the trailing-space attributes).
- Core Web Vitals targets on mobile: **LCP < 2.0 s, CLS < 0.05, INP < 200 ms, Lighthouse ≥ 95 in all four categories.**
- Page weight on the home page < 500 KB on first load.

### Structured data
- Home: `Organization` (logo, sameAs → X, Instagram, Facebook, LinkedIn company page, App Store developer page, Play developer page), `WebSite`.
- `/apps/`: `ItemList` of `MobileApplication`.
- App pages: as in §6. Case studies: `CreativeWork`. Services: `Service` + `ProfessionalService` (areaServed, Chandigarh).

### On-page keywords (starting set, validate in Search Console after launch)
- Studio: "mobile app development company Chandigarh", "Flutter app development India", "iOS and Android app developers".
- Each app owns its category terms: *student planner app*, *homework tracker*; *senior dog care app*, *pet medication tracker*; *spoken English app for kids India*; *expense tracker app*.
- One internal link from the home page and `/apps/` to every app; every app links back to `/apps/` and to two sibling apps.

### Measurement
- Google Search Console + Bing Webmaster Tools: verify the domain, submit the sitemap, watch coverage.
- Analytics: Cloudflare Web Analytics or Plausible (cookie-free, no consent banner), or GA4 with a consent banner. Track store-badge clicks and form submits as events.
- Rich Results Test and the Schema validator on every template.

---

## 8. Reach and growth

1. **Store ↔ site loop:** every App Store and Play listing links its marketing URL to its `/apps/<slug>/` page, and each page links back with badges carrying UTM or campaign tokens (`ct=` / `pt=` for Apple, `utm_` for Play). This is free backlinks plus attribution.
2. **Share-ready previews:** a custom 1200×630 OG image per app and for the home page, so links look good on WhatsApp, LinkedIn and X.
3. **Company presence:** a LinkedIn *company* page instead of `/in/`, a Google Business Profile (Chandigarh), consistent NAP (name, address, phone) everywhere, and fixed footer social links.
4. **Content:** one article per app per month on the blog (for example "How to track your senior dog's medications"), each linking to the app page. Decide whether the blog moves onto the main domain (open question 1).
5. **Launch channels per new app:** Product Hunt, Indie Hackers, relevant subreddits, AlternativeTo, Uneed, education and pet communities, and press kits (`/apps/<slug>/press/` with logo, screenshots and a one-pager).
6. **Conversion:** sticky "Start a project" CTA, WhatsApp click-to-chat, Calendly link, and a working form via Formspree or Web3Forms (free tier, no backend).

---

## 9. Accessibility and quality
- WCAG 2.1 AA: contrast, focus-visible styles, a skip link, `alt` on every image, labelled form fields, 44 px touch targets, keyboard-operable menus and sliders.
- Works with JS off: content and links are in the HTML; JS only adds enhancements.
- Tested on Safari iOS, Chrome Android, and desktop Chrome, Safari and Firefox, at 360 px, 768 px and 1440 px.

---

## 10. Phased roadmap (all on `feature/site-revamp`)

Each phase ends with a commit, plus a checkpoint you review in the browser.

| Phase | Scope | Done when |
|---|---|---|
| **0. Housekeeping** | `.gitignore` (`.DS_Store`), untrack `.DS_Store`, add `docs/` (this plan) | Clean `git status` |
| **1. Quick SEO wins (low risk)** | Fill in title, meta, OG and canonical on the home page; fix mailto/tel links and trailing-space attributes; `robots.txt`, root `sitemap.xml`, `404.html`; BolBolo canonical + absolute og:image; Organization JSON-LD | Validator clean; Rich Results Test passes. *Could ship to `main` on its own early.* |
| **2. Design system** ✅ | `assets/css/site.css` tokens and components, header, footer, buttons, cards, light/dark with toggle. *Uses the system font stack instead of a self-hosted font (zero font bytes); the style-guide page was skipped as the home page exercises every component* | Done |
| **3. New home page** ✅ | `index.html` rebuilt (hero, stats, apps, client work, services, process, testimonials, team, contact) with no jQuery, Bootstrap or third-party requests; contact form posts to FormSubmit via `assets/js/site.js` | Done. Local check: 14 requests, 137 KB first load, CLS 0. Lighthouse run still to do |
| **4. Projects** ✅ | `data/projects.json` + `tools/build.mjs` generate the home app and client grids, `/apps/` hub (with filters), `/work/` page, shared header/footer, "More apps" strips and the sitemap | Done. `node tools/build.mjs --check` passes |
| **5. App pages** ✅ | `apps/_template/` (noindex, blocked in robots.txt); all four app pages pass the checklist; PennyTrailTracker gets a product intro above its support links at the same URL (store-linked URL kept); 1200×630 share images via `tools/og.mjs`; old `/helptopics/` pages canonicalise to `apps/classmate/` | Done |
| **6. Services, About, Contact** ✅ | `/services/` + four service pages generated from `data/services.json` (Service + FAQPage JSON-LD); `/about/` and `/contact/`; team, testimonials, process and contact form shared from `data/company.json`; nav is now Apps · Work · Services · About · Start a project | Done |
| **7. Polish** ✅ | Contrast fixes (accent/danger text tokens), hidden h2s on listing pages, page cross-fade (View Transitions), legacy `lib/ css/ js/ contactform/ img/` removed (80 files, 6.2 MB) | Done. Lighthouse CLI not run (needs an npm download) |

---

## 11. Verification before merging

Run locally (`python3 -m http.server 8080` from the repo root), plus:

- [ ] `npx html-validate "**/*.html"`: no errors on new pages
- [ ] Link check: `lychee --offline .` for internal links, then a full run for external ones
- [ ] Lighthouse (mobile) on `/`, `/apps/`, two app pages and `/contact/`: ≥ 95 in each category
- [ ] axe DevTools: zero serious or critical issues
- [ ] Google Rich Results Test on the home page and one app page
- [ ] OG previews via the LinkedIn Post Inspector / opengraph.xyz
- [ ] Manual pass on phone, tablet and desktop, light and dark, with reduced motion on
- [ ] **Regression list:** every store-linked URL still returns 200 (script compares a URL list from `main` to the branch); `/.well-known/*` bytes unchanged; Pet OS `join.html`/`invite.html` unchanged
- [ ] Contact form delivers a test message

## 12. Merge and deploy
1. Open a PR `feature/site-revamp` → `main` with before/after screenshots and Lighthouse scores.
2. Optional preview: deploy the branch to a free Cloudflare Pages or Netlify preview URL for review on real devices (GitHub Pages only serves `main`).
3. Merge → GitHub Pages redeploys automatically (≈1 min). Check `https://www.logicbolts.si/` and the regression URL list in production.
4. After launch: submit the sitemap in Search Console and Bing, request indexing for the home page, `/apps/` and each app page, update the store listings' marketing URLs, and post the launch on LinkedIn.
5. Rollback: `git revert` the merge commit; Pages redeploys the old site.

---

## 13. Open questions
All seven earlier questions are answered; see §0. Still to settle:
1. ~~BootstrapMade footer credit~~: removed on request in Phase 1; Phase 3 replaces the template entirely.
2. `docs/` is served publicly by GitHub Pages. **Agreed: delete this plan before merging to `main`.**
