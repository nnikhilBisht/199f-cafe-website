/* 199°F Cafe: custom cursor.
   A 38 px ring with a 1.5 px violet outline follows the pointer with a short, smooth lag,
   and a 6 px violet dot sits exactly on the pointer. Over something you can click or open
   (buttons, links, cards, photos, menu tabs) the ring grows to 60 px with a faint violet fill
   and the dot shrinks to 4 px; pressing squeezes the ring (30 px, or 50 px while hovering).
   The normal arrow is hidden. In text fields the typing caret comes back.
   Not used on touch screens. With reduced motion the ring follows without lag or easing. */
(function () {
  "use strict";
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var ACTIVE = "a, button, [role='button'], [role='tab'], label, summary, select, .sig-card, .clip, .sc, .map, .tab, .way, " +
    ".chip, .price-filter, .photo-card, .category-art, .category-dish-photo, .cf-zoomable, .cf-deck-card, .dish-photo";
  var FIELDS = "input:not([type='radio']):not([type='checkbox']):not([type='range']):not([type='submit']):not([type='button']), textarea, [contenteditable='true'], iframe";

  var ring = document.createElement("div"), dot = document.createElement("div");
  ring.className = "cursor-ring"; dot.className = "cursor-dot";
  ring.setAttribute("aria-hidden", "true"); dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(ring); document.body.appendChild(dot);
  document.documentElement.classList.add("has-cursor");
  if (still) document.documentElement.classList.add("cursor-still");

  var mx = -100, my = -100, rx = -100, ry = -100, shown = false, last = 0, running = false;
  function place(el, x, y) { el.style.transform = "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)"; }
  function frame(now) {
    // frame-rate independent easing: about 0.2 of the remaining distance per 60 Hz frame
    var dt = last ? Math.min(64, now - last) : 16; last = now;
    var k = still ? 1 : 1 - Math.pow(1 - 0.2, dt / 16.67);
    rx += (mx - rx) * k; ry += (my - ry) * k;
    if (Math.abs(mx - rx) < 0.05) rx = mx;
    if (Math.abs(my - ry) < 0.05) ry = my;
    place(ring, rx, ry);
    // Stop the loop once the ring has caught up; the next mouse move restarts it
    if (rx === mx && ry === my) { running = false; last = 0; return; }
    requestAnimationFrame(frame);
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(frame); } }

  function show(on) { ring.classList.toggle("is-on", on); dot.classList.toggle("is-on", on); }
  window.addEventListener("mousemove", function (e) {
    mx = e.clientX; my = e.clientY;
    place(dot, mx, my);
    if (!shown) { shown = true; rx = mx; ry = my; show(true); }
    wake();
  }, { passive: true });

  var state = "";
  function set(next) {
    if (next === state) return;
    state = next;
    ring.classList.toggle("is-hover", next === "hover"); dot.classList.toggle("is-hover", next === "hover");
    ring.classList.toggle("is-field", next === "field"); dot.classList.toggle("is-field", next === "field");
  }
  document.addEventListener("mouseover", function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest(FIELDS)) return set("field");
    set(t.closest(ACTIVE) ? "hover" : "");
  });
  document.addEventListener("mousedown", function () { ring.classList.add("is-press"); dot.classList.add("is-press"); });
  document.addEventListener("mouseup", function () { ring.classList.remove("is-press"); dot.classList.remove("is-press"); });
  document.documentElement.addEventListener("mouseleave", function () { show(false); shown = false; });
  document.documentElement.addEventListener("mouseenter", function () { if (mx > -100) show(true); });
  window.addEventListener("blur", function () { show(false); shown = false; });
})();
