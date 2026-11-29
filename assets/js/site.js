// LogicBolts site behaviour. Progressive enhancement only: every link and
// section works without this file.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  /* Theme toggle (initial theme is set by the inline script in <head>) */
  const toggle = $(".theme-toggle");
  const syncThemeButton = () => {
    if (!toggle) return;
    const dark = root.dataset.theme === "dark" ||
      (!root.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    if (!root.dataset.theme) root.dataset.theme = dark ? "dark" : "light";
  };
  syncThemeButton();
  toggle?.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("lb-theme", root.dataset.theme); } catch {}
    syncThemeButton();
  });

  const header = $(".site-header");

  /* Mobile menu */
  const menuBtn = $(".menu-toggle");
  const nav = $("#site-nav");
  const setMenu = (open) => {
    nav?.classList.toggle("is-open", open);
    header?.classList.toggle("menu-open", open);
    menuBtn?.setAttribute("aria-expanded", String(open));
  };
  menuBtn?.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  nav?.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  /* Header state + back-to-top */
  const toTop = $(".to-top");
  const onScroll = () => {
    const y = scrollY;
    header?.classList.toggle("is-scrolled", y > 12);
    toTop?.classList.toggle("is-visible", y > 900);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Highlight the nav link of the section in view */
  const links = $$('#site-nav a[href^="#"]');
  const sections = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => {
          if (a.getAttribute("href") === "#" + en.target.id) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => spy.observe(s));
  }

  /* Reveal on scroll */
  const revealEls = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
  }

  /* Count-up numbers */
  const counters = $$("[data-count]");
  const runCounter = (el) => {
    const end = Number(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = end + suffix; return; }
    const start = performance.now(), dur = 1200;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ("IntersectionObserver" in window) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { runCounter(en.target); co.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach((el) => co.observe(el));
  }

  /* Testimonial carousel buttons */
  const track = $(".quotes");
  $$("[data-scroll]").forEach((btn) => btn.addEventListener("click", () => {
    if (!track) return;
    const card = track.firstElementChild;
    const step = card ? card.getBoundingClientRect().width + 20 : 400;
    track.scrollBy({ left: Number(btn.dataset.scroll) * step, behavior: reduceMotion ? "auto" : "smooth" });
  }));

  /* Contact form → FormSubmit (AJAX endpoint, JSON reply) */
  const form = $("#contact-form");
  if (form) {
    const status = $(".form-status", form);
    const button = $("button[type=submit]", form);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (form.elements._honey?.value) return; // bot
      button.disabled = true;
      status.dataset.state = "";
      status.textContent = "Sending…";
      try {
        const res = await fetch(form.action, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !(data.success === true || data.success === "true")) throw new Error(data.message || "Request failed");
        form.reset();
        status.dataset.state = "ok";
        status.textContent = "Thanks! Your message is on its way. We usually reply within one working day.";
      } catch (err) {
        // Show FormSubmit's own reason when it gives one (for example, the form still
        // needs activating from the link emailed to logicbolts@gmail.com).
        const reason = err && err.message && err.message !== "Request failed" && !/fetch|network/i.test(err.message) ? err.message : "";
        status.dataset.state = "error";
        status.innerHTML = 'Sorry, that didn\'t go through. Please email us at <a href="mailto:logicbolts@gmail.com">logicbolts@gmail.com</a>.';
        if (reason) {
          const detail = document.createElement("span");
          detail.className = "form-status-detail";
          detail.textContent = reason;
          status.append(document.createElement("br"), detail);
        }
      } finally {
        button.disabled = false;
      }
    });
  }

  /* "Notify me" links pre-select the form topic, on this page (data-topic)
     or arriving from another page (/?topic=…#contact) */
  const topic = $("#f-topic");
  const setTopic = (value) => {
    if (topic && value && [...topic.options].some((o) => o.value === value)) topic.value = value;
  };
  setTopic(new URLSearchParams(location.search).get("topic"));
  $$("[data-topic]").forEach((a) => a.addEventListener("click", () => setTopic(a.dataset.topic)));

  /* App filters on /apps/ */
  const filterBtns = $$("[data-filter]");
  const filterCards = $$(".apps-grid--hub .app-card");
  const empty = $(".filter-empty");
  filterBtns.forEach((btn) => btn.addEventListener("click", () => {
    const [kind, value] = btn.dataset.filter.split(":");
    filterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    let shown = 0;
    filterCards.forEach((card) => {
      const match = kind === "all" ||
        (kind === "status" && card.dataset.status === value) ||
        (kind === "cat" && card.dataset.categories.split(" ").includes(value));
      card.hidden = !match;
      if (match) { shown++; card.classList.add("is-in"); }
    });
    if (empty) empty.hidden = shown > 0;
  }));

  /* Opened straight from disk (file://): folder links like "apps/" would show a
     directory listing, so point them at the folder's index.html. No effect online. */
  if (location.protocol === "file:") {
    $$("a[href]").forEach((a) => {
      const href = a.getAttribute("href");
      if (/^([a-z]+:|#)/i.test(href)) return;
      const m = href.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
      const path = m[1];
      if (path === "" || path.endsWith("/") || path === "." || path === "..") {
        a.setAttribute("href", (path ? path.replace(/\/?$/, "/") : "./") + "index.html" + (m[2] || "") + (m[3] || ""));
      }
    });
  }

  /* Footer year */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
