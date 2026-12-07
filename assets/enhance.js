// 199°F Cafe: extra animation layer (scroll reveals, tilt, lightbox, progress bar).
// Runs on the menu page after React has rendered. Plain JS; uses the shared hook in cafe.js.
(() => {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------- Intro curtain (first visit per session only) ----------
  function liftIntro() {
    const intro = document.querySelector(".cf-intro");
    if (!intro) return;
    intro.classList.add("is-done");
    root.classList.remove("cf-intro-on");
    try { sessionStorage.setItem("cfIntroSeen", "1"); } catch {}
    setTimeout(() => intro.remove(), 1100);
  }
  if (root.classList.contains("cf-intro-on")) {
    const started = performance.now();
    const done = () => setTimeout(liftIntro, Math.max(0, 1000 - (performance.now() - started)));
    if (document.readyState === "complete") done();
    else addEventListener("load", done, { once: true });
    setTimeout(liftIntro, 3000); // never block the page for long
  }

  // ---------- Scroll progress bar ----------
  const bar = document.createElement("div");
  bar.className = "cf-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.append(bar);
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = root.scrollHeight - innerHeight;
      bar.style.setProperty("--p", max > 0 ? (scrollY / max).toFixed(4) : 0);
      ticking = false;
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- Cursor glow ----------
  if (finePointer && !reduced) {
    const glow = document.createElement("div");
    glow.className = "cf-glow";
    glow.setAttribute("aria-hidden", "true");
    document.body.append(glow);
    addEventListener("pointermove", (e) => {
      glow.style.setProperty("--x", e.clientX + "px");
      glow.style.setProperty("--y", e.clientY + "px");
    }, { passive: true });
  }

  // ---------- Shared observer: adds .is-in when something scrolls into view ----------
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      seen.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });

  const REVEAL_IMAGES = [
    ".gallery-card img", ".room-photo img", ".step-photo img", ".solan-photo img",
    ".miniature-frame img", ".dish-photo img", ".rail-photo img", ".room-tile img",
    ".category-photo img",
  ].join(",");
  const SPLIT_HEADINGS = [
    ".gallery-head h2", ".menu-head h2", ".room-grid h2", ".reviews-head h2",
    ".solan-copy h2", ".find-copy h2",
  ].join(",");
  const RISE_GROUPS = [".facts", ".visit-details", ".find-actions"];

  function splitWords(h) {
    if (h.dataset.cfSplit) return;
    h.dataset.cfSplit = "1";
    const label = h.textContent;
    let i = 0;
    const walk = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          for (const part of child.textContent.split(/(\s+)/)) {
            if (!part) continue;
            if (/^\s+$/.test(part)) { frag.append(part); continue; }
            const w = document.createElement("span");
            w.className = "w";
            const inner = document.createElement("span");
            inner.style.setProperty("--i", i++);
            inner.textContent = part;
            w.append(inner);
            frag.append(w);
          }
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      }
    };
    walk(h);
    h.setAttribute("aria-label", label);
    h.classList.add("cf-words");
    seen.observe(h);
  }

  function setUp(scope) {
    if (!reduced) {
      for (const img of scope.querySelectorAll(REVEAL_IMAGES)) {
        if (img.classList.contains("cf-reveal")) continue;
        img.classList.add("cf-reveal");
        seen.observe(img);
      }
      for (const h of scope.querySelectorAll(SPLIT_HEADINGS)) splitWords(h);
      for (const sel of RISE_GROUPS) {
        for (const group of scope.querySelectorAll(sel)) {
          [...group.children].forEach((el, i) => {
            if (el.classList.contains("cf-rise")) return;
            el.classList.add("cf-rise");
            el.style.setProperty("--i", i);
            seen.observe(el);
          });
        }
      }
    }
    for (const card of scope.querySelectorAll(".gallery-card, .room-photo, .rail-photo, .room-tile")) addTilt(card);
    for (const img of scope.querySelectorAll(
      ".gallery-card img, .room-photo img, .step-photo img, .room-tile img, .dish-photo img, .dish-thumb img, .rail-photo img, .menu-photos img, .category-photo img, .building-photo img, .hero-photo img"
    )) makeZoomable(img);
    for (const b of scope.querySelectorAll(".button")) magnet(b);
    watchArrival(scope);
  }

  // ---------- 3D tilt + light sheen on photo cards ----------
  function addTilt(card) {
    if (!finePointer || reduced || card.dataset.cfTilt) return;
    card.dataset.cfTilt = "1";
    card.classList.add("cf-tilt");
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--ry", ((x - 0.5) * 12).toFixed(2) + "deg");
      card.style.setProperty("--rx", ((0.5 - y) * 12).toFixed(2) + "deg");
      card.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
      card.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      card.classList.add("is-tilting");
    });
    card.addEventListener("pointerleave", () => card.classList.remove("is-tilting"));
  }

  // ---------- Magnetic buttons ----------
  function magnet(b) {
    if (!finePointer || reduced || b.dataset.cfMagnet) return;
    b.dataset.cfMagnet = "1";
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.25;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.35;
      b.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
    });
    b.addEventListener("pointerleave", () => { b.style.translate = ""; });
  }

  // ---------- Hero: photos lean toward the pointer ----------
  const hero = document.querySelector(".hero");
  if (hero && finePointer && !reduced) {
    hero.addEventListener("pointermove", (e) => {
      const x = e.clientX / innerWidth - 0.5;
      const y = e.clientY / innerHeight - 0.5;
      hero.querySelectorAll(".hero-polaroid").forEach((p, i) => {
        const depth = i ? 26 : 40;
        p.style.setProperty("--tx", (x * depth).toFixed(1) + "px");
        p.style.setProperty("--ty", (y * depth).toFixed(1) + "px");
        p.style.setProperty("--ry", (x * 14).toFixed(1) + "deg");
        p.style.setProperty("--rx", (-y * 14).toFixed(1) + "deg");
      });
    });
  }

  // ---------- "Find us": light up the route steps and the arrival badge ----------
  function watchArrival(scope) {
    const steps = scope.querySelectorAll(".route-steps li:not([data-cf-route])");
    if (steps.length) {
      steps.forEach((li) => { li.dataset.cfRoute = "1"; });
      const io = new IntersectionObserver((entries) => {
        for (const en of entries) en.target.classList.toggle("is-reached", en.isIntersecting || en.boundingClientRect.top < 0);
      }, { rootMargin: "0px 0px -45% 0px" });
      steps.forEach((li) => io.observe(li));
    }
    const photo = scope.querySelector(".building-photo");
    if (photo && !photo.dataset.cfArrive) {
      photo.dataset.cfArrive = "1";
      new IntersectionObserver(([en]) => photo.classList.toggle("is-arrived", en.isIntersecting), { threshold: 0.6 }).observe(photo);
    }
  }

  // ---------- Lightbox for every real photo ----------
  let box;
  function lightbox() {
    if (box) return box;
    box = document.createElement("div");
    box.className = "cf-lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Photo");
    box.innerHTML = '<button type="button" aria-label="Close photo">×</button><figure><img alt=""><figcaption></figcaption></figure>';
    document.body.append(box);
    const close = () => { box.classList.remove("is-open"); box._opener?.focus(); };
    box.addEventListener("click", (e) => { if (e.target === box || e.target.closest("button")) close(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && box.classList.contains("is-open")) close(); });
    return box;
  }
  function makeZoomable(img) {
    if (img.dataset.cfZoom) return;
    img.dataset.cfZoom = "1";
    img.classList.add("cf-zoomable");
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    const open = () => {
      const b = lightbox();
      const big = b.querySelector("img");
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      const cap = img.closest("figure")?.querySelector("figcaption")?.textContent;
      b.querySelector("figcaption").textContent = cap && !/^Photo:/.test(cap) ? cap : img.alt;
      b._opener = img;
      b.classList.add("is-open");
      b.querySelector("button").focus();
    };
    img.addEventListener("click", (e) => { e.preventDefault(); open(); });
    img.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  }

  // ---------- Run once React has rendered, and again for anything added later ----------
  // Wait (briefly) for React's first render, then let the shared hook handle re-renders
  const start = (tries = 0) => {
    const main = document.querySelector("#root");
    if (!main) return;
    if (!main.firstChild) { if (tries < 400) setTimeout(() => start(tries + 1), 25); return; }
    if (window.CF && CF.onMenuRender) CF.onMenuRender(() => setUp(document)); else setUp(document);
  };
  start();
})();
