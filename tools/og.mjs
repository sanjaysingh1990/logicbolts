// Renders 1200×630 Open Graph share images with headless Chrome (macOS).
//   node tools/og.mjs
// Edit the CARDS list to add an app. Output is JPEG via `sips`.
//   node tools/og.mjs kalmdew   renders only cards whose output path contains "kalmdew"
import { writeFileSync, mkdtempSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const f = (p) => pathToFileURL(join(ROOT, p)).href;

const CARDS = [
  {
    out: "assets/img/og/logicbolts.jpg",
    bg: "linear-gradient(150deg,#0a1d55 0%,#071338 55%,#050b22 100%)", accent: "#50d8af",
    icon: null, eyebrow: "App studio · Chandigarh, India", title: "We design and build<br><span>apps people keep using.</span>",
    sub: "iOS, Android, web and AI · Makers of ClassMate+, PennyTrailTracker, Pet OS and BolBolo",
    shots: ["assets/img/apps/bolbolo-speaking.webp", "assets/img/apps/petos-phone-home-dashboard.webp"],
    icons: ["assets/img/apps/classmate-icon.webp", "assets/img/apps/pennytrail-icon.webp", "assets/img/apps/petos-icon.webp", "assets/img/apps/bolbolo-icon.webp"],
  },
  {
    out: "apps/classmate/assets/og-image.jpg",
    bg: "linear-gradient(150deg,#0b5f80 0%,#0d3f63 60%,#0a2540 100%)", accent: "#7fdcff",
    icon: "apps/classmate/assets/icon-512.png", eyebrow: "Free · App Store & Google Play", title: "ClassMate+<br><span>Homework, exam &amp; class planner</span>",
    sub: "Works offline · Private by design · Optional Google Drive backup", shots: [], icons: [],
  },
  {
    out: "apps/pennytrailtracker/assets/og-image.jpg",
    bg: "linear-gradient(150deg,#2b2f8f 0%,#1d1f5e 60%,#121338 100%)", accent: "#6ee7b7",
    icon: "apps/pennytrailtracker/assets/icon.png", eyebrow: "Now on Google Play", title: "PennyTrailTracker<br><span>Expense tracking without the typing</span>",
    sub: "AI receipt & SMS scanning · Budgets · Goals · Multi-currency", shots: [], icons: [],
  },
  {
    out: "apps/bolbolo/assets/img/og-image.jpg",
    bg: "linear-gradient(150deg,#ff7a3d 0%,#e2552a 55%,#a8361a 100%)", accent: "#fff2b8",
    icon: "apps/bolbolo/assets/img/bolo.png", eyebrow: "Coming soon · Ages 2.5–9", title: "BolBolo<br><span>Spoken English adventures for kids</span>",
    sub: "Games, stories, songs and speaking practice with Bolo the parrot · No ads",
    shots: ["assets/img/apps/bolbolo-speaking.webp", "assets/img/apps/bolbolo-map.webp"], icons: [],
  },
  {
    out: "apps/kalmdew/assets/og-image.jpg",
    bg: "linear-gradient(150deg,#0f3b5c 0%,#0b2440 58%,#07162b 100%)", accent: "#7fe3ef",
    icon: "apps/kalmdew/assets/icon-512.png", eyebrow: "Coming soon · iPhone & Android", title: "Kalmdew<br><span>A calm, private mood check-in</span>",
    sub: "Mood journal · Water · Breathing &amp; meditation · Encrypted on your phone",
    shots: [], icons: [],
  },
];
const only = process.argv[2];

const html = (c) => `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px;overflow:hidden}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#fff;background:${c.bg};position:relative;display:flex;align-items:center;padding:0 72px}
body::before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:56px 56px;-webkit-mask-image:radial-gradient(ellipse at 70% 40%,#000 15%,transparent 70%)}
.text{position:relative;flex:1;max-width:${c.shots.length ? 640 : 820}px}
.brand{display:flex;align-items:center;gap:12px;font-weight:800;font-size:28px;margin-bottom:38px}
.brand svg{width:44px;height:44px}
.brand b{color:#50d8af}
.eyebrow{font-size:20px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${c.accent};margin-bottom:16px}
h1{font-size:${c.shots.length ? 58 : 64}px;line-height:1.06;letter-spacing:-.03em;font-weight:800;margin-bottom:24px}
h1 span{color:${c.accent}}
p{font-size:24px;line-height:1.4;color:rgba(255,255,255,.82)}
.icons{display:flex;gap:12px;margin-top:28px}.icons img{width:56px;height:56px;border-radius:14px;border:2px solid rgba(255,255,255,.3)}
.appicon{width:220px;height:220px;border-radius:52px;box-shadow:0 30px 60px -20px rgba(0,0,0,.6);position:relative;margin-left:40px;flex:none}
.shots{position:relative;display:flex;gap:22px;margin-left:30px;align-self:flex-end;margin-bottom:-60px}
.shots img{width:210px;aspect-ratio:360/756;object-fit:cover;object-position:top;border-radius:30px;box-shadow:0 30px 70px -20px rgba(0,0,0,.6)}
.shots img:first-child{margin-top:60px}
</style></head><body>
<div class="text">
  <div class="brand"><svg viewBox="0 0 40 40"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0c2e8a"/><stop offset="1" stop-color="#2dc899"/></linearGradient></defs><rect width="40" height="40" rx="11" fill="url(#g)"/><path d="M22.5 6 11 22.2h7.6L16.8 34 29 17.4h-7.8L22.5 6Z" fill="#fff"/></svg><span>Logic<b>Bolts</b></span></div>
  <div class="eyebrow">${c.eyebrow}</div>
  <h1>${c.title}</h1>
  <p>${c.sub}</p>
  ${c.icons.length ? `<div class="icons">${c.icons.map((i) => `<img src="${f(i)}">`).join("")}</div>` : ""}
</div>
${c.shots.length ? `<div class="shots">${c.shots.map((s) => `<img src="${f(s)}">`).join("")}</div>` : c.icon ? `<img class="appicon" src="${f(c.icon)}">` : ""}
</body></html>`;

if (!existsSync(CHROME)) { console.error("Google Chrome not found at " + CHROME); process.exit(1); }
const tmp = mkdtempSync(join(tmpdir(), "lb-og-"));
try {
  for (const c of CARDS.filter((c) => !only || c.out.includes(only))) {
    const page = join(tmp, "card.html"), png = join(tmp, "card.png");
    writeFileSync(page, html(c));
    execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
      "--force-device-scale-factor=1", "--window-size=1200,630", `--screenshot=${png}`, pathToFileURL(page).href], { stdio: "ignore" });
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "84", png, "--out", join(ROOT, c.out)], { stdio: "ignore" });
    console.log("wrote", c.out);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
