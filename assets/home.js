/* 199°F Cafe, home page: interactions and motion.
   GSAP + ScrollTrigger for animation, Lenis for smooth scrolling (all from CDN, already used by the site).
   Without them, or when the visitor asks for reduced motion, the page works and everything is visible. */
(function () {
  "use strict";

  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var motion = root.classList.contains("motion") && hasGsap;
  if (!motion) root.classList.remove("motion", "intro-on");
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  var finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Solan time (IST) ---------- */
  var HOURS = (window.CF && CF.info && CF.info.hours) || [[600, 1305], [660, 1290], [660, 1320], [600, 1305], [600, 1305], [600, 1305], [600, 1305]]; // Sun..Sat, minutes (single source: cafe.js)
  function ist() { var n = new Date(); return new Date(n.getTime() + (n.getTimezoneOffset() + 330) * 60000); }
  function fmt(m) { var h = Math.floor(m / 60), n = m % 60; return (h % 12 || 12) + (n ? ":" + (n < 10 ? "0" : "") + n : "") + (h < 12 ? " am" : " pm"); }
  (function status() {
    var now = ist(), day = now.getDay(), mins = now.getHours() * 60 + now.getMinutes();
    var open = mins >= HOURS[day][0] && mins < HOURS[day][1];
    var el = $(".hero-status");
    if (el) {
      el.classList.toggle("is-open", open);
      $(".status-text", el).textContent = open ? "Open now, until " + fmt(HOURS[day][1])
        : mins < HOURS[day][0] ? "Closed now, opens at " + fmt(HOURS[day][0])
        : "Closed now, opens tomorrow at " + fmt(HOURS[(day + 1) % 7][0]);
    }
    $$(".hours li").forEach(function (li) { li.classList.toggle("is-today", +li.getAttribute("data-day") === day); });
    $$(".year").forEach(function (y) { y.textContent = now.getFullYear(); });
  })();

  /* ---------- Flowing ribbons (canvas) ----------
     Several translucent bands, each made of many fine strands, curve across the canvas and
     slowly twist (the strands cross where a band turns over). Drawn additively in blue-grey,
     silver, violet and lavender, like the ribbons behind the NYX hero. */
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function Ribbons(canvas, preset) {
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var W = 0, H = 0, dpr = 1, running = false, visible = false, raf = 0, t0 = performance.now();
    var BANDS = preset === "statement" ? [
      { y: 0.30, amp: 0.10, f: 1.15, s: 0.05, p: 0.4, w: 0.20, tw: 1.4, ts: 0.07, n: 26, c: [150, 160, 200], a: 0.55 },
      { y: 0.55, amp: 0.14, f: 0.85, s: -0.04, p: 2.1, w: 0.26, tw: 1.1, ts: -0.05, n: 30, c: [128, 121, 255], a: 0.6 },
      { y: 0.70, amp: 0.09, f: 1.45, s: 0.06, p: 4.0, w: 0.14, tw: 1.8, ts: 0.06, n: 20, c: [210, 214, 232], a: 0.42 },
      { y: 0.44, amp: 0.12, f: 1.0, s: -0.035, p: 5.3, w: 0.18, tw: 1.25, ts: 0.045, n: 22, c: [169, 138, 237], a: 0.45 }
    ] : [
      { y: 0.24, amp: 0.08, f: 1.2, s: 0.05, p: 0.2, w: 0.18, tw: 1.3, ts: 0.06, n: 26, c: [196, 202, 226], a: 0.5 },
      { y: 0.36, amp: 0.11, f: 0.9, s: -0.04, p: 1.7, w: 0.24, tw: 1.05, ts: -0.05, n: 30, c: [150, 160, 205], a: 0.55 },
      { y: 0.50, amp: 0.10, f: 1.35, s: 0.06, p: 3.3, w: 0.15, tw: 1.6, ts: 0.07, n: 22, c: [128, 121, 255], a: 0.5 },
      { y: 0.30, amp: 0.13, f: 0.75, s: 0.03, p: 4.6, w: 0.2, tw: 1.2, ts: -0.04, n: 24, c: [225, 226, 238], a: 0.32 }
    ];
    var SEG = 96, TILT = preset === "statement" ? 0.1 : -0.14;
    function size() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, W > 1400 ? 1.5 : 2);
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      if (!running) draw((performance.now() - t0) / 1000);
    }
    function draw(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.rotate(TILT); ctx.translate(-W * 0.65, -H / 2);
      ctx.globalCompositeOperation = "lighter";
      var span = W * 1.3, hh = H;
      for (var b = 0; b < BANDS.length; b++) {
        var B = BANDS[b], xs = [], cy = [], hw = [];
        for (var i = 0; i <= SEG; i++) {
          var u = i / SEG, x = u * span, k = u * Math.PI * 2;
          xs.push(x);
          cy.push(hh * (B.y + B.amp * Math.sin(k * B.f + t * B.s * 6 + B.p) + B.amp * 0.45 * Math.sin(k * B.f * 2.3 - t * B.s * 4 + B.p * 1.7)));
          // signed half width: passes through zero where the ribbon twists over
          hw.push(hh * B.w * 0.5 * Math.sin(k * B.tw * 0.5 + t * B.ts * 5 + B.p * 0.8));
        }
        var grad = ctx.createLinearGradient(0, 0, span, 0), c = B.c.join(",");
        grad.addColorStop(0, "rgba(" + c + ",0)");
        grad.addColorStop(0.2, "rgba(" + c + ",1)");
        grad.addColorStop(0.75, "rgba(" + c + ",1)");
        grad.addColorStop(1, "rgba(" + c + ",0)");
        // the sheet: a faint fill between the two edges
        ctx.globalAlpha = B.a * 0.13;
        ctx.fillStyle = grad;
        ctx.beginPath();
        for (i = 0; i <= SEG; i++) ctx[i ? "lineTo" : "moveTo"](xs[i], cy[i] - hw[i]);
        for (i = SEG; i >= 0; i--) ctx.lineTo(xs[i], cy[i] + hw[i]);
        ctx.closePath(); ctx.fill();
        // the strands
        ctx.strokeStyle = grad;
        for (var n = 0; n <= B.n; n++) {
          var f = n / B.n - 0.5, edge = Math.abs(f) * 2;
          ctx.globalAlpha = B.a * (0.12 + 0.5 * edge * edge);
          ctx.lineWidth = edge > 0.95 ? 1.1 : 0.6;
          ctx.beginPath();
          for (i = 0; i <= SEG; i++) {
            var y = cy[i] + hw[i] * f * 2 + Math.sin(i * 0.21 + n * 0.7 + t * 0.6) * 0.6;
            ctx[i ? "lineTo" : "moveTo"](xs[i], y);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    function loop(now) { draw((now - t0) / 1000); raf = requestAnimationFrame(loop); }
    function play() { if (running || reduce || !visible || document.hidden) return; running = true; raf = requestAnimationFrame(loop); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    size();
    window.addEventListener("resize", function () { clearTimeout(canvas._rt); canvas._rt = setTimeout(size, 120); });
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : play(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? play() : stop(); }, { rootMargin: "120px" }).observe(canvas);
    } else { visible = true; play(); }
  }
  $$("canvas[data-ribbons]").forEach(function (c) { Ribbons(c, c.getAttribute("data-ribbons")); });

  /* ---------- Split words for the rise animation ---------- */
  function split(el) {
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"), inner = document.createElement("span");
            w.className = "w"; inner.textContent = part; w.appendChild(inner); frag.appendChild(w); words.push(inner);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== "BR") { walk(n); }
      });
    })(el);
    $$("em, .grad", el).forEach(function (g) { g.classList.add("has-gw"); $$(".w > span", g).forEach(function (w) { w.classList.add("gw"); w._g = g; }); });
    gradWords = gradWords.concat(words.filter(function (w) { return w._g; }));
    return words;
  }
  // keep one continuous gradient across the words of an accent phrase
  var gradWords = [];
  function placeGradients() {
    gradWords.forEach(function (w) {
      var g = w._g.getBoundingClientRect(), r = w.getBoundingClientRect();
      w.style.backgroundSize = Math.max(1, g.width) + "px 100%";
      w.style.backgroundPosition = -(r.left - g.left) + "px 0";
    });
  }
  window.addEventListener("resize", function () { clearTimeout(placeGradients._t); placeGradients._t = setTimeout(placeGradients, 150); });

  /* ---------- Smooth scrolling and anchor links ---------- */
  var lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    root.classList.add("is-smooth");
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    if (root.classList.contains("intro-on")) lenis.stop();
  }
  var header = $(".site-header");
  function headerH() { return header ? header.offsetHeight : 0; }
  function goTo(hash) {
    var target = hash === "#top" ? document.body : $(hash);
    if (!target) return false;
    if (lenis) lenis.scrollTo(hash === "#top" ? 0 : target, { offset: -headerH() - 8, duration: 1.4 });
    else if (hash === "#top") window.scrollTo(0, 0);
    else target.scrollIntoView();
    var focusEl = target.matches("form") ? $("input", target) : target;
    if (focusEl && focusEl !== document.body) {
      if (!focusEl.matches("a, button, input, select, textarea, [tabindex]")) focusEl.setAttribute("tabindex", "-1");
      setTimeout(function () { focusEl.focus({ preventScroll: true }); }, lenis ? 900 : 0);
    }
    if (history.pushState) history.pushState(null, "", hash);
    return true;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var hash = a.getAttribute("href");
    if (hash.length < 2) return;
    closeNav();
    if (goTo(hash)) e.preventDefault();
  });

  /* ---------- Header: glass when scrolled, hides on the way down ---------- */
  var lastY = window.scrollY, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle("is-scrolled", y > 40);
      if (!navOpen) header.classList.toggle("is-hidden", y > lastY && y > 480);
    }
    lastY = y; ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  header && header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });

  // Underline the nav link for the section on screen
  var navLinks = $$(".nav-links a");
  if ("IntersectionObserver" in window && navLinks.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { if (a.getAttribute("href") === "#" + en.target.id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach(function (a) { var s = $(a.getAttribute("href")); if (s) io.observe(s); });
  }

  /* ---------- Mobile menu ---------- */
  var toggle = $(".nav-toggle"), mnav = $("#mobile-nav"), navOpen = false;
  function setNav(open) {
    if (!toggle || !mnav || open === navOpen) return;
    navOpen = open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mnav.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open) { header.classList.remove("is-hidden"); setTimeout(function () { var f = $("a", mnav); f && f.focus(); }, 300); }
  }
  function closeNav() { if (navOpen) { setNav(false); toggle.focus({ preventScroll: true }); } }
  if (toggle) toggle.addEventListener("click", function () { setNav(!navOpen); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeNav(); });
  matchMedia("(min-width: 1081px)").addEventListener("change", function (m) { if (m.matches) setNav(false); });

  /* ---------- Menu tabs ---------- */
  (function tabs() {
    var list = $(".tabs"), tabs = $$(".tab"), panels = $$(".panel"), ink = $(".tab-ink");
    if (!list || !tabs.length) return;
    $("#menu").classList.add("has-tabs");
    var current = 0;
    function placeInk() {
      var t = tabs[current];
      if (ink) { ink.style.width = t.offsetWidth + "px"; ink.style.transform = "translateX(" + t.offsetLeft + "px)"; }
    }
    function select(i, focus) {
      if (i === current && !focus) return;
      var changed = i !== current;
      current = i;
      tabs.forEach(function (t, n) {
        t.setAttribute("aria-selected", String(n === i));
        t.tabIndex = n === i ? 0 : -1;
        panels[n].hidden = n !== i;
      });
      if (focus) tabs[i].focus({ preventScroll: true });
      // keep the chosen tab in view inside the scrolling tab row (mobile)
      var t = tabs[i], l = t.offsetLeft - 20, r = t.offsetLeft + t.offsetWidth + 20;
      if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) list.scrollTo({ left: l, behavior: motion ? "smooth" : "auto" });
      placeInk();
      if (changed && motion) {
        var p = panels[i];
        gsap.fromTo($(".panel-art .clip", p), { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.9, ease: "expo.out" });
        gsap.fromTo($$(".panel-art h3, .panel-art p, .menu-group h4, .item", p), { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.022, clearProps: "transform" });
      }
      if (hasGsap) ScrollTrigger.refresh();
    }
    panels.forEach(function (p, n) { p.hidden = n !== 0; });
    tabs.forEach(function (t, n) {
      t.addEventListener("click", function () { select(n); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, to = null;
        if (k === "ArrowRight") to = (n + 1) % tabs.length;
        else if (k === "ArrowLeft") to = (n - 1 + tabs.length) % tabs.length;
        else if (k === "Home") to = 0;
        else if (k === "End") to = tabs.length - 1;
        if (to !== null) { e.preventDefault(); select(to, true); }
      });
    });
    placeInk();
    window.addEventListener("resize", placeInk);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeInk);
  })();

  /* ---------- Signatures: horizontal rail ---------- */
  var sig = $(".sig"), rail = $(".sig-rail"), bar = $(".sig-progress i"), count = $(".sig-current");
  var sigTotal = rail ? $$(".sig-card", rail).length : 1;
  if ($(".sig-total")) $(".sig-total").textContent = (sigTotal < 10 ? "0" : "") + sigTotal;
  function sigProgress(p) {
    if (bar) bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    if (count) { var n = Math.min(sigTotal, Math.round(p * (sigTotal - 1)) + 1); count.textContent = (n < 10 ? "0" : "") + n; }
  }
  if (rail) rail.addEventListener("scroll", function () {
    if (sig.classList.contains("is-pinned")) return;
    var max = rail.scrollWidth - rail.clientWidth;
    sigProgress(max > 0 ? rail.scrollLeft / max : 0);
  }, { passive: true });

  /* ---------- Everything below needs GSAP and motion ---------- */
  if (!motion) {
    var l = $(".loader"); if (l) l.parentNode.removeChild(l);
    root.classList.add("hero-ready");
    return;
  }

  var heroWords = [];
  $$(".hero [data-split]").forEach(function (el) { heroWords = heroWords.concat(split(el)); });
  gsap.set(heroWords, { yPercent: 118 });

  function playHero() {
    root.classList.add("hero-ready");
    placeGradients();
    var tl = gsap.timeline({ defaults: { ease: "power4.out" } });
    tl.fromTo(".hero .ribbons", { opacity: 0 }, { opacity: 1, duration: 2.4, ease: "power2.out" }, 0)
      .to(heroWords, { yPercent: 0, duration: 1.3, stagger: 0.08 }, 0.1)
      .fromTo(".hero .h-in", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.12, clearProps: "transform" }, 0.5);
  }

  /* ---------- Loader: the water heats from 0 to 199°F on a dial, steam rises, the screen parts ---------- */
  (function loader() {
    var el = $(".loader");
    if (!el) return playHero();
    if (!root.classList.contains("intro-on")) { el.parentNode.removeChild(el); return playHero(); }
    el.classList.add("is-live");
    try { sessionStorage.setItem("f199-intro", "1"); } catch (e) {}
    var q = function (s) { return el.querySelectorAll(s); }, one = function (s) { return el.querySelector(s); };
    var num = one(".intro-num"), ticks = q(".intro-tick"), t = { v: 0 }, started = false, HEAT = 1.7;
    function start() {
      if (started) return; started = true;
      root.classList.remove("intro-on");
      el.style.pointerEvents = "none";
      if (lenis) lenis.start();
      playHero();
    }
    var tl = gsap.timeline({ defaults: { ease: "power3.out" }, onComplete: function () { start(); if (el.parentNode) el.parentNode.removeChild(el); off(); } });
    tl.to(one(".intro-core"), { opacity: 1, scale: 1, duration: 0.6 })
      .to(ticks, { opacity: 1, duration: 0.4, stagger: 0.006 }, "<")
      .to(one(".intro-hint"), { opacity: 1, duration: 0.6 }, "<0.3")
      // Heat the water: 0°F to 199°F while the dial fills and each tick lights as the arc passes it
      .to(t, { v: 199, duration: HEAT, ease: "power2.inOut", onUpdate: function () { num.textContent = Math.round(t.v); } }, "-=0.35")
      .to(one(".dial-fill"), { strokeDashoffset: 0, duration: HEAT, ease: "power2.inOut" }, "<")
      .to(ticks, { stroke: "#a98aed", duration: 0.15, stagger: { each: HEAT / ticks.length, ease: "power2.inOut" } }, "<")
      .to(one(".intro-temp"), { color: "#ff8a5b", duration: HEAT, ease: "power2.in" }, "<")
      // At temperature: the label turns over and steam rises
      .to(one(".intro-label-a"), { yPercent: -100, duration: 0.45, ease: "power3.inOut" })
      .to(one(".intro-label-b"), { yPercent: -100, duration: 0.45, ease: "power3.inOut" }, "<")
      .to(one(".intro-temp"), { scale: 1.05, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.inOut" }, "<")
      .to(q(".intro-steam path"), { strokeDashoffset: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: "power2.out" }, "<")
      .to(q(".intro-steam path"), { y: -12, opacity: 0, duration: 0.5, ease: "power1.in" })
      // Out: the dial lifts away, a seam of light draws across, and the screen parts
      .to(one(".intro-core"), { opacity: 0, y: -16, duration: 0.45, ease: "power2.in" }, "<0.1")
      .to(one(".intro-hint"), { opacity: 0, duration: 0.3 }, "<")
      .to(one(".intro-seam"), { scaleX: 1, duration: 0.5, ease: "power3.inOut" }, "<0.15")
      .add(start)
      .to(one(".intro-top"), { yPercent: -100, duration: 1, ease: "power4.inOut" }, "+=0.02")
      .to(one(".intro-bottom"), { yPercent: 100, duration: 1, ease: "power4.inOut" }, "<")
      .to(one(".intro-seam"), { opacity: 0, duration: 0.35 }, "<");
    function hurry() { tl.timeScale(4); }
    var evs = ["pointerdown", "keydown", "wheel", "touchstart"];
    function off() { evs.forEach(function (n) { window.removeEventListener(n, hurry); }); }
    evs.forEach(function (n) { window.addEventListener(n, hurry, { passive: true }); });
  })();

  /* ---------- Hero: the two title lines drift apart as you scroll (as on NYX) ---------- */
  $$(".hero [data-drift]").forEach(function (el) {
    var d = +el.getAttribute("data-drift");
    gsap.to(el, { x: function () { return d * window.innerWidth * 0.3; }, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true, invalidateOnRefresh: true } });
  });
  gsap.to(".hero-copy", { opacity: 0.1, ease: "none", scrollTrigger: { trigger: ".hero", start: "20% top", end: "bottom top", scrub: true } });
  gsap.to(".hero .ribbons", { yPercent: 14, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

  /* ---------- 3D photo showcase ----------
     The stage is pinned while the photos travel out of the depth toward the viewer:
     each print starts small and far behind the title, turns gently toward the centre,
     grows as it comes closer and glides off past the edge of the screen. The title
     stays flat on top so it is always readable. */
  (function showcase() {
    var sec = $(".showcase");
    if (!sec) return;
    var world = $(".showcase-world", sec), scene = $(".showcase-scene", sec), copy = $(".showcase-copy", sec);
    var panels = $$(".sc", sec), bar = $(".showcase-progress i", sec);
    sec.classList.add("is-3d");
    // spread the prints around the title on a golden-angle spiral, so prints that are
    // close in time never sit next to each other on screen
    var WIDTHS = [30, 24, 33, 26, 28, 22, 31, 25];
    var P = panels.map(function (p, i) {
      var a = i * 2.39996 + 0.6, ring = 0.85 + 0.15 * ((i * 7) % 3) / 2;
      var x = Math.cos(a) * 0.34 * ring, y = Math.sin(a) * 0.3 * ring;
      return { x: x, y: y, w: WIDTHS[i % WIDTHS.length], rx: -y * 26, ry: -x * 46, rz: ((i % 3) - 1) * 2.5 };
    });
    function small() { return window.innerWidth < 760; }
    function dims(i) {
      var img = $("img", panels[i]), ratio = (+img.getAttribute("height") || 1) / (+img.getAttribute("width") || 1);
      ratio = Math.min(1.3, Math.max(0.68, ratio));
      var w = (small() ? P[i].w * 2.35 : P[i].w) * window.innerWidth / 100;
      w = small() ? Math.max(190, Math.min(w, 320)) : Math.max(280, Math.min(w, 600));
      return { w: w, h: w * ratio };
    }
    function X(i, k) { return P[i].x * window.innerWidth * (small() ? 0.7 : 1) * k; }
    function Y(i, k) { return P[i].y * window.innerHeight * k; }
    function layout() { panels.forEach(function (p, i) { var d = dims(i); p.style.width = d.w + "px"; p.style.height = d.h + "px"; }); }
    layout();
    // fetch the photos a little before the stage arrives, so none of them flies in empty
    ScrollTrigger.create({ trigger: sec, start: "top 300%", once: true, onEnter: function () { $$("img", sec).forEach(function (im) { im.loading = "eager"; }); } });
    gsap.set(panels, { xPercent: -50, yPercent: -50 });
    gsap.set(copy, { xPercent: -50, yPercent: -50 });

    var tl = gsap.timeline({ defaults: { ease: "none" } });
    var STEP = 0.4, DUR = 4.2, total = STEP * (panels.length - 1) + DUR;
    tl.fromTo(world, { rotationY: -6, rotationX: 3 }, { rotationY: 6, rotationX: -3, duration: total }, 0);
    tl.fromTo(copy, { opacity: 0.2, z: -160, scale: 0.94 }, { opacity: 1, z: 0, scale: 1, duration: 1.4, ease: "power2.out" }, 0);
    panels.forEach(function (p, i) {
      var at = i * STEP, c = P[i], img = $("img", p);
      tl.fromTo(p,
        { x: function () { return X(i, 0.8); }, y: function () { return Y(i, 0.75); }, z: -2200, rotationX: c.rx * 1.3, rotationY: c.ry * 1.3, rotationZ: c.rz },
        { x: function () { return X(i, 2.3); }, y: function () { return Y(i, 2.0); }, z: 620, rotationX: -c.rx * 0.5, rotationY: -c.ry * 0.55, rotationZ: -c.rz * 0.5, duration: DUR }, at);
      tl.fromTo(img, { scale: 1.18 }, { scale: 1, duration: DUR, ease: "power2.out" }, at);
      tl.fromTo(p, { opacity: 0 }, { opacity: 1, duration: DUR * 0.24, ease: "power2.out" }, at);
      tl.to(p, { opacity: 0, duration: DUR * 0.1, ease: "power1.in" }, at + DUR * 0.9);
    });

    ScrollTrigger.create({
      trigger: sec, start: "top top", end: function () { return "+=" + Math.round(window.innerHeight * (1 + panels.length * (small() ? 0.2 : 0.24))); },
      pin: true, scrub: 1.2, animation: tl, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 2,
      onUpdate: function (self) { if (bar) bar.style.transform = "scaleX(" + self.progress.toFixed(4) + ")"; },
      onRefreshInit: layout
    });
    // a small extra tilt toward the pointer
    if (finePointer) {
      var tx = gsap.quickTo(scene, "rotationY", { duration: 1.4, ease: "power3.out" }), ty = gsap.quickTo(scene, "rotationX", { duration: 1.4, ease: "power3.out" });
      sec.addEventListener("mousemove", function (e) { tx((e.clientX / window.innerWidth - 0.5) * 6); ty(-(e.clientY / window.innerHeight - 0.5) * 4); });
      sec.addEventListener("mouseleave", function () { tx(0); ty(0); });
    }
  })();

  /* ---------- Scroll reveals ---------- */
  $$("[data-split]").forEach(function (el) {
    if (el.closest(".hero") || el.closest(".loader")) return;
    var w = split(el);
    gsap.set(w, { yPercent: 118 });
    ScrollTrigger.create({ trigger: el, start: "top 86%", once: true, onEnter: function () {
      placeGradients();
      gsap.to(w, { yPercent: 0, duration: 1.15, ease: "power4.out", stagger: 0.05 });
    } });
  });

  var reveals = $$("[data-reveal]");
  gsap.set(reveals, { opacity: 0, y: 30 });
  ScrollTrigger.batch(reveals, { start: "top 90%", once: true, onEnter: function (batch) {
    // after a jump (anchor, reload, find-in-page) things already above the screen just appear,
    // and the ones on screen share a short stagger
    var seen = batch.filter(function (el) { return el.getBoundingClientRect().bottom > 0; });
    var past = batch.filter(function (el) { return seen.indexOf(el) < 0; });
    if (past.length) gsap.set(past, { opacity: 1, y: 0, clearProps: "transform" });
    if (seen.length) gsap.to(seen, { opacity: 1, y: 0, duration: 1, ease: "power3.out", stagger: Math.min(0.08, 0.6 / Math.max(1, seen.length)), clearProps: "transform" });
  } });

  $$("[data-clip]").forEach(function (fig) {
    var img = $("img", fig);
    gsap.set(fig, { clipPath: "inset(100% 0% 0% 0%)" });
    gsap.set(img, { scale: 1.25 });
    ScrollTrigger.create({ trigger: fig, start: "top 88%", once: true, onEnter: function () {
      gsap.to(fig, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "expo.inOut" });
      gsap.to(img, { scale: 1, duration: 1.9, ease: "expo.out", delay: 0.1 });
    } });
  });

  $$("img[data-speed]").forEach(function (img) {
    var s = (+img.getAttribute("data-speed") || 0.1) * 50;
    gsap.fromTo(img, { yPercent: -s }, { yPercent: s, ease: "none", scrollTrigger: { trigger: img.parentNode, start: "top bottom", end: "bottom top", scrub: true } });
  });

  // Numbers count up the first time they are seen
  $$("[data-count]").forEach(function (el) {
    var to = parseFloat(el.getAttribute("data-count")), dp = +el.getAttribute("data-dp") || 0, o = { v: 0 };
    el.style.fontVariantNumeric = "tabular-nums";
    el.textContent = (0).toFixed(dp);
    ScrollTrigger.create({ trigger: el, start: "top 92%", once: true, onEnter: function () {
      gsap.to(o, { v: to, duration: 1.8, ease: "power3.out", onUpdate: function () { el.textContent = o.v.toFixed(dp); } });
    } });
  });

  /* ---------- Signatures: pinned horizontal scroll on wide screens ---------- */
  ScrollTrigger.matchMedia({
    "(min-width: 901px)": function () {
      if (!rail) return;
      sig.classList.add("is-pinned");
      // the rail is moved with a transform, so load its photos before it arrives
      ScrollTrigger.create({ trigger: sig, start: "top 300%", once: true, onEnter: function () { $$("img", rail).forEach(function (im) { im.loading = "eager"; }); } });
      rail.scrollLeft = 0;
      var dist = function () { return Math.max(0, rail.scrollWidth - document.documentElement.clientWidth); };
      var tw = gsap.to(rail, { x: function () { return -dist(); }, ease: "none", scrollTrigger: {
        trigger: sig, start: "top top", end: function () { return "+=" + dist(); },
        pin: sig, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 1,
        onUpdate: function (self) { sigProgress(self.progress); }
      } });
      return function () { sig.classList.remove("is-pinned"); tw.scrollTrigger && tw.scrollTrigger.kill(); tw.kill(); gsap.set(rail, { clearProps: "transform" }); };
    }
  });

  // Cards tilt a touch toward the pointer
  if (finePointer) $$(".sig-card").forEach(function (c) {
    var rx = gsap.quickTo(c, "rotationY", { duration: 0.8, ease: "power3.out" }), ry = gsap.quickTo(c, "rotationX", { duration: 0.8, ease: "power3.out" });
    gsap.set(c, { transformPerspective: 900 });
    c.addEventListener("mousemove", function (e) { var r = c.getBoundingClientRect(); rx(((e.clientX - r.left) / r.width - 0.5) * 6); ry(-((e.clientY - r.top) / r.height - 0.5) * 6); });
    c.addEventListener("mouseleave", function () { rx(0); ry(0); });
  });

  // Footer wordmark drifts up as the page ends
  gsap.fromTo(".footer-word", { yPercent: 40 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: ".footer-word", start: "top bottom", end: "bottom bottom", scrub: true } });

  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  window.addEventListener("load", function () { ScrollTrigger.refresh(); placeGradients(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); placeGradients(); });
})();
