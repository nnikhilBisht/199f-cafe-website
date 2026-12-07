/* 199°F Cafe menu: guest-favourite badges, price filters and an order basket
   that sends the order to the cafe on WhatsApp. Works on top of the menu that
   the page's React code renders, and re-applies itself when the menu re-renders
   (for example while searching). */
(function () {
  "use strict";

  var CF = window.CF || {};
  var CAFE_WHATSAPP = (CF.info && CF.info.whatsapp) || "919816584626";
  var STORE_KEY = "cf-order-v1";
  var MAX_QTY = 20;          // per dish; a bigger order is better arranged by phone
  // Every dish this page offers, name -> current menu price. Filled as the "+" buttons
  // are made, and used to correct or drop items saved in an older visit.
  var catalogue = {};
  var dropped = 0;
  var RANGES = [
    { id: "all", label: "All", test: function () { return true; } },
    { id: "u150", label: "Under ₹150", test: function (p) { return p < 150; } },
    { id: "150-250", label: "₹150–₹250", test: function (p) { return p >= 150 && p <= 250; } },
    { id: "250", label: "₹250+", test: function (p) { return p > 250; } }
  ];
  var range = RANGES[0];
  var order = load();

  // ---------- helpers ----------
  function rupees(n) { return "₹" + n.toLocaleString("en-IN"); }
  function priceOf(text) {
    var m = /₹\s*([\d,]+)/.exec(text || "");
    return m ? Number(m[1].replace(/,/g, "")) : null;
  }
  // Only keep well-formed items: a name, a positive whole-rupee price, 1 to MAX_QTY
  function clean(list) {
    if (!Array.isArray(list)) return [];
    var seen = {};
    return list.filter(function (i) {
      if (!i || typeof i.name !== "string" || !i.name.trim() || seen[i.name]) return false;
      var price = Number(i.price), qty = Math.floor(Number(i.qty));
      if (!isFinite(price) || price <= 0 || !isFinite(qty) || qty < 1) return false;
      seen[i.name] = true;
      i.price = price; i.qty = Math.min(qty, MAX_QTY);
      return true;
    }).map(function (i) { return { name: i.name, price: i.price, qty: i.qty }; });
  }
  function load() {
    try { return clean(JSON.parse(localStorage.getItem(STORE_KEY))); } catch (e) { return []; }
  }
  // Bring a saved order in line with today's menu: update changed prices and drop
  // dishes that are no longer on it. Runs once this page's dishes are known.
  function reconcile() {
    if (!Object.keys(catalogue).length) return;
    var changed = false;
    order = order.filter(function (i) {
      if (!(i.name in catalogue)) { dropped++; changed = true; return false; }
      if (catalogue[i.name] !== i.price) { i.price = catalogue[i.name]; changed = true; }
      return true;
    });
    if (changed) { save(); if (btn) render(); }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(order)); } catch (e) {}
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // ---------- badges, add buttons ----------
  // The "+" turns into an inline "− 1 +" stepper once the dish is in the order
  function makeAddButton(name, price) {
    catalogue[name] = price;
    var wrap = el("span", "cf-add");
    wrap.dataset.name = name;
    var b = el("button", "add-dish", "+");
    b.type = "button";
    b.setAttribute("aria-label", "Add " + name + ", " + rupees(price) + ", to your order");
    b.addEventListener("click", function () { add(name, price, b); });
    var step = el("span", "cf-step");
    var minus = el("button", "cf-step-minus", "−"); minus.type = "button";
    minus.setAttribute("aria-label", "One less " + name);
    var qty = el("span", "cf-step-qty"); qty.setAttribute("aria-hidden", "true");
    var plus = el("button", "cf-step-plus", "+"); plus.type = "button";
    plus.setAttribute("aria-label", "One more " + name);
    minus.addEventListener("click", function () { remove(name); });
    plus.addEventListener("click", function () { add(name, price, plus); });
    step.append(minus, qty, plus);
    wrap.append(b, step);
    syncOne(wrap);
    return wrap;
  }
  function qtyOf(name) {
    var it = order.find(function (i) { return i.name === name; });
    return it ? it.qty : 0;
  }
  function syncOne(wrap, roll) {
    var q = qtyOf(wrap.dataset.name), on = q > 0;
    var box = wrap.querySelector(".cf-step-qty");
    // Only touch the DOM when something changed, so the MutationObserver stays quiet
    if (wrap.classList.contains("has-qty") !== on) wrap.classList.toggle("has-qty", on);
    if (on && box.textContent !== String(q)) {
      var up = roll && Number(box.textContent || 0) < q;
      box.textContent = String(q);
      if (roll && !reduceMotion()) box.animate(
        [{ transform: "translateY(" + (up ? 70 : -70) + "%)" }, { transform: "none" }],
        { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
  }
  function syncSteppers(roll) {
    document.querySelectorAll(".cf-add").forEach(function (w) { syncOne(w, roll); });
  }
  function reduceMotion() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }

  function decorate() {
    document.querySelectorAll(".dish-row:not([data-cf])").forEach(function (row) {
      row.dataset.cf = "1";
      var nameEl = row.querySelector(".dish-name");
      var priceEl = row.querySelector(".dish-price");
      if (!nameEl) return;
      var name = nameEl.textContent.replace(/,\s*a guest favourite$/i, "").trim();
      var min = priceOf(priceEl && priceEl.textContent);
      row.dataset.price = min == null ? "" : String(min);

      if (/^white sauce pasta$/i.test(name)) {
        // The menu data writes "…, a guest favourite" into the name; the badge says it instead
        nameEl.childNodes.forEach(function (n) {
          if (n.nodeType === 3) n.data = n.data.replace(/,\s*a guest favourite$/i, "");
        });
        var badge = el("span", "dish-badge", "Guest favourite");
        badge.title = "A guest called it the best white sauce pasta of their life (Google review)";
        nameEl.appendChild(badge);
      }

      var variants = row.querySelectorAll(".dish-variants li");
      if (variants.length) {
        variants.forEach(function (li) {
          var p = priceOf(li.textContent);
          var label = li.childNodes[0] ? li.childNodes[0].textContent.trim() : "";
          if (p != null) li.appendChild(makeAddButton(name + " (" + label + ")", p));
        });
      } else if (min != null) {
        row.querySelector(".dish-line").appendChild(makeAddButton(name, min));
      }
    });

    document.querySelectorAll(".dish-section-title:not([data-cf])").forEach(function (h) {
      h.dataset.cf = "1";
    });
    applyFilter();
  }

  // ---------- price filter ----------
  var countEl;
  function buildFilter() {
    if (document.querySelector(".price-filter")) return;
    var bar = document.querySelector(".category-bar");
    if (!bar) return;
    var row = el("div", "cf-filter-row");
    var wrap = el("div", "price-filter");
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label", "Filter dishes by price");
    wrap.appendChild(el("span", "price-filter-label", "Price"));
    RANGES.forEach(function (r) {
      var b = el("button", null, r.label);
      b.type = "button";
      b.setAttribute("aria-pressed", r === range ? "true" : "false");
      b.addEventListener("click", function () {
        range = r;
        wrap.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        applyFilter();
      });
      wrap.appendChild(b);
    });
    countEl = el("span", "price-filter-count");
    countEl.setAttribute("aria-live", "polite");
    wrap.appendChild(countEl);
    row.appendChild(wrap);
    bar.appendChild(row);
  }

  function applyFilter() {
    var shown = 0;
    document.querySelectorAll(".dish-row").forEach(function (row) {
      var p = row.dataset.price === "" ? null : Number(row.dataset.price);
      var ok = p == null ? range.id === "all" : range.test(p);
      row.classList.toggle("is-filtered-out", !ok);
      if (ok) shown++;
    });
    document.querySelectorAll(".dish-section").forEach(function (s) {
      s.classList.toggle("cf-empty-group", !s.querySelector(".dish-row:not(.is-filtered-out)"));
    });
    var label = shown + (shown === 1 ? " dish" : " dishes");
    // Only touch the DOM when the text changes, so the MutationObserver doesn't loop
    if (countEl && countEl.textContent !== label) countEl.textContent = label;
  }

  // ---------- basket ----------
  var btn, countBadge, drawer, backdrop, listEl, totalEl, lastFocus;

  function buildBasket() {
    btn = el("button", "cf-basket-btn");
    btn.type = "button";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 7V6a5 5 0 0 1 10 0v1h2.2a1 1 0 0 1 1 .9l1 13a1 1 0 0 1-1 1.1H3.8a1 1 0 0 1-1-1.1l1-13a1 1 0 0 1 1-.9H7zm2 0h6V6a3 3 0 0 0-6 0v1z"/></svg><span class="cf-basket-text">Your order</span>';
    countBadge = el("span", "cf-basket-count");
    countBadge.setAttribute("aria-live", "polite");
    btn.appendChild(countBadge);
    btn.addEventListener("click", openDrawer);

    drawer = el("aside", "cf-drawer");
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-labelledby", "cf-drawer-title");
    drawer.hidden = true;
    drawer.innerHTML =
      '<header><h2 id="cf-drawer-title">Your order</h2><button type="button" class="cf-drawer-close" aria-label="Close your order">×</button></header>' +
      '<div class="cf-drawer-body"><ul class="cf-order-list"></ul></div>' +
      '<footer>' +
      '<div class="cf-order-type" role="radiogroup" aria-label="How would you like it?">' +
      '<label><input type="radio" name="cf-type" value="Dine-in" checked><span>Dine-in</span></label>' +
      '<label><input type="radio" name="cf-type" value="Takeaway"><span>Takeaway</span></label></div>' +
      '<div class="cf-grand"><span>Total</span><strong class="cf-grand-total">₹0</strong></div>' +
      '<p class="cf-fine">Prices from the cafe’s menu. Taxes and the final bill are confirmed at the cafe.</p>' +
      '<button type="button" class="button button-primary cf-send">Send order on WhatsApp</button>' +
      '<a class="cf-zomato-link" href="https://www.zomato.com/solan/199f-cafe-solan-locality/order" target="_blank" rel="noopener noreferrer"><span class="zomato-dot" aria-hidden="true"></span>Want it delivered? Order on Zomato<span class="cf-sr"> (opens in a new tab)</span></a>' +
      '<button type="button" class="cf-clear">Clear order</button>' +
      '</footer>';
    backdrop = el("div", "cf-drawer-backdrop");
    backdrop.addEventListener("click", closeDrawer);
    listEl = drawer.querySelector(".cf-order-list");
    totalEl = drawer.querySelector(".cf-grand-total");
    drawer.querySelector(".cf-drawer-close").addEventListener("click", closeDrawer);
    drawer.querySelector(".cf-send").addEventListener("click", send);
    drawer.querySelector(".cf-clear").addEventListener("click", function () { order = []; dropped = 0; save(); render(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) closeDrawer();
      if (e.key === "Tab" && drawer.classList.contains("is-open")) trapFocus(e);
    });
    document.body.append(btn, drawer, backdrop);
    render();
  }

  function trapFocus(e) {
    var f = drawer.querySelectorAll("button, input, a[href]");
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  var hideTimer = 0;
  function openDrawer() {
    clearTimeout(hideTimer);   // reopening during the closing slide must not hide it
    lastFocus = document.activeElement;
    drawer.hidden = false;
    requestAnimationFrame(function () {
      drawer.classList.add("is-open");
      backdrop.classList.add("is-open");
      drawer.querySelector(".cf-drawer-close").focus();
    });
  }
  function closeDrawer() {
    drawer.classList.remove("is-open");
    backdrop.classList.remove("is-open");
    hideTimer = setTimeout(function () { drawer.hidden = true; }, 500);
    if (lastFocus) lastFocus.focus();
  }

  var FLY_MS = 720;
  function add(name, price, from) {
    if (!(price > 0)) return;
    var item = order.find(function (i) { return i.name === name; });
    var first = !item;
    if (item && item.qty >= MAX_QTY) { toast(name, price, true); return; }
    if (item) { item.qty++; item.price = price; } else order.push({ name: name, price: price, qty: 1 });
    save();
    render(true);
    var wrap = from.closest(".cf-add");
    if (wrap) {
      ring(wrap);
      // Keep keyboard focus on the control the visitor is using after the "+" morphs away
      if (first && document.activeElement === from) wrap.querySelector(".cf-step-plus").focus();
      var line = wrap.closest(".dish-line, li");
      if (line && !reduceMotion()) { line.classList.remove("cf-flash"); void line.offsetWidth; line.classList.add("cf-flash"); }
    }
    fly(from);
    toast(name, price);
  }
  function remove(name) {
    var idx = order.findIndex(function (i) { return i.name === name; });
    if (idx < 0) return;
    var wrap = document.querySelector('.cf-add[data-name="' + CSS.escape(name) + '"]');
    var last = order[idx].qty === 1;
    if (!--order[idx].qty) order.splice(idx, 1);
    save();
    render();
    syncSteppers(true);
    bumpCount();
    if (last && wrap && wrap.contains(document.activeElement)) wrap.querySelector(".add-dish").focus();
  }

  // A gold ring ripples out from the button
  function ring(wrap) {
    if (reduceMotion()) return;
    var r = el("span", "cf-ring");
    wrap.appendChild(r);
    r.animate([{ transform: "scale(.6)", opacity: .9 }, { transform: "scale(2.2)", opacity: 0 }],
      { duration: 600, easing: "cubic-bezier(.2,.8,.2,1)" }).onfinish = function () { r.remove(); };
  }

  // A gold dot (with two trailing sparks) arcs from the dish into the basket
  function fly(from) {
    if (reduceMotion()) { syncSteppers(false); bumpCount(); return; }
    var a = from.getBoundingClientRect(), b = btn.getBoundingClientRect();
    var x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
    // The basket may still be sliding in for the first item: aim at where it will end up
    var lift = 0;
    try { lift = new DOMMatrix(getComputedStyle(btn).transform).m42; } catch (e) {}
    var x1 = b.left + 28, y1 = b.top - lift + b.height / 2;
    var cx = (x0 + x1) / 2, cy = Math.max(110, Math.min(y0, y1) - Math.min(150, Math.max(60, Math.abs(x1 - x0) * .2)));
    function frames(scaleEnd) {
      var f = [];
      for (var k = 0; k <= 10; k++) {
        var t = k / 10, u = 1 - t;
        var x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
        f.push({ transform: "translate(" + (x - x0) + "px," + (y - y0) + "px) scale(" + (1 + (scaleEnd - 1) * t) + ")", offset: t });
      }
      return f;
    }
    [0, 1, 2].forEach(function (n) {
      var dot = el("span", "cf-fly" + (n ? " cf-fly-spark" : ""));
      dot.style.left = x0 + "px"; dot.style.top = y0 + "px";
      document.body.appendChild(dot);
      dot.animate(frames(n ? .3 : .55), { duration: FLY_MS, delay: n * 55, easing: "cubic-bezier(.45,0,.25,1)", fill: "backwards" })
        .onfinish = function () { dot.remove(); };
    });
    syncSteppers(true);
    setTimeout(bumpCount, FLY_MS - 60);
  }

  // The basket catches the dot: the count rolls to the new number and the bag pulses
  var shownCount = null;
  function bumpCount() {
    var count = order.reduce(function (s, i) { return s + i.qty; }, 0);
    var old = shownCount;
    shownCount = count;
    countBadge.innerHTML = "";
    var n = el("span", null, String(count));
    countBadge.appendChild(n);
    if (old == null || old === count || reduceMotion()) return;
    n.animate([{ transform: "translateY(" + (count > old ? 110 : -110) + "%)" }, { transform: "none" }],
      { duration: 380, easing: "cubic-bezier(.2,1.4,.4,1)" });
    btn.animate([{ transform: "scale(1)" }, { transform: "scale(1.09) rotate(-3deg)", offset: .35 }, { transform: "scale(.97) rotate(1deg)", offset: .7 }, { transform: "scale(1)" }],
      { duration: 520, easing: "ease-out" });
    var pulse = el("span", "cf-basket-pulse");
    btn.appendChild(pulse);
    pulse.animate([{ transform: "scale(1)", opacity: .7 }, { transform: "scale(1.35, 1.7)", opacity: 0 }], { duration: 650, easing: "ease-out" })
      .onfinish = function () { pulse.remove(); };
  }

  // A short note confirms what was added, with a shortcut to the order
  var toastEl, toastTimer;
  function toast(name, price, atMax) {
    if (!toastEl) {
      toastEl = el("div", "cf-toast");
      toastEl.setAttribute("role", "status");
      toastEl.innerHTML = '<span class="cf-toast-tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '<span class="cf-toast-text"><strong></strong><small></small></span><button type="button" class="cf-toast-view">View order</button>';
      toastEl.querySelector(".cf-toast-view").addEventListener("click", function () { hideToast(); openDrawer(); });
      document.body.appendChild(toastEl);
    }
    toastEl.querySelector("strong").textContent = atMax ? MAX_QTY + " × " + name + " is the most per order" : "Added " + name;
    var q = qtyOf(name);
    toastEl.querySelector("small").textContent = atMax ? "For a bigger order, please call the cafe." : rupees(price) + (q > 1 ? " · " + q + " in your order" : "");
    toastEl.classList.remove("is-in"); void toastEl.offsetWidth; toastEl.classList.add("is-in");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 2800);
  }
  function hideToast() { if (toastEl) toastEl.classList.remove("is-in"); }

  function render(deferCount) {
    var count = order.reduce(function (s, i) { return s + i.qty; }, 0);
    var total = order.reduce(function (s, i) { return s + i.qty * i.price; }, 0);
    if (!deferCount) { bumpCount(); syncSteppers(false); }
    btn.classList.toggle("has-items", count > 0);
    btn.setAttribute("aria-label", "Your order: " + count + (count === 1 ? " item" : " items") + ", " + rupees(total));
    btn.tabIndex = count > 0 ? 0 : -1;
    totalEl.textContent = rupees(total);
    drawer.querySelector(".cf-send").disabled = false;
    listEl.innerHTML = "";
    if (dropped) listEl.appendChild(el("li", "cf-empty cf-note", dropped === 1
      ? "One dish from an earlier visit is no longer on the menu and was removed."
      : dropped + " dishes from an earlier visit are no longer on the menu and were removed."));
    if (!order.length) {
      listEl.appendChild(el("li", "cf-empty cf-empty-msg", "Your order is empty. Tap + next to any dish."));
      return;
    }
    order.forEach(function (item, idx) {
      var li = el("li", "cf-order-item");
      li.appendChild(el("span", "cf-order-name", item.name));
      li.appendChild(el("span", "cf-order-unit", rupees(item.price) + " each"));
      var line = el("div", "cf-order-line");
      var qty = el("div", "cf-qty");
      var minus = el("button", null, "−"); minus.type = "button"; minus.setAttribute("aria-label", "One less " + item.name);
      var plus = el("button", null, "+"); plus.type = "button"; plus.setAttribute("aria-label", "One more " + item.name);
      minus.addEventListener("click", function () {
        item.qty = Math.max(0, item.qty - 1);
        if (!item.qty) order.splice(order.indexOf(item), 1);
        save(); render(); focusList();
      });
      plus.disabled = item.qty >= MAX_QTY;
      plus.addEventListener("click", function () { if (item.qty < MAX_QTY) item.qty++; save(); render(); focusList(); });
      qty.append(minus, el("span", null, String(item.qty)), plus);
      line.append(qty, el("span", "cf-order-total", rupees(item.qty * item.price)));
      li.appendChild(line);
      listEl.appendChild(li);
    });
  }
  function focusList() {
    var b = listEl.querySelector("button") || drawer.querySelector(".cf-drawer-close");
    if (drawer.classList.contains("is-open") && !drawer.contains(document.activeElement)) b.focus();
  }

  function send() {
    if (!order.length) { drawer.querySelector(".cf-order-list .cf-empty-msg").animate([{ transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "none" }], 300); return; }
    var type = drawer.querySelector('input[name="cf-type"]:checked').value;
    var total = order.reduce(function (s, i) { return s + i.qty * i.price; }, 0);
    var lines = order.map(function (i) { return i.qty + " × " + i.name + " — " + rupees(i.qty * i.price); });
    var text = "Hello 199°F Cafe! I'd like to order (" + type + "):\n\n" + lines.join("\n") +
      "\n\nTotal: " + rupees(total) + " (as per menu prices)\n\nPlease confirm the order and the final bill. Thank you!";
    window.open("https://wa.me/" + CAFE_WHATSAPP + "?text=" + encodeURIComponent(text), "_blank", "noopener");
  }

  // ---------- home page: the same basket, on the showcase prints, menu rows and signature cards ----------
  function decorateHome() {
    // photos in the 3D showcase carry data-add / data-price and a .sc-add slot
    document.querySelectorAll("[data-add]:not([data-cf])").forEach(function (fig) {
      fig.dataset.cf = "1";
      var price = Number(fig.dataset.price), slot = fig.querySelector(".sc-add") || fig;
      if (price) slot.appendChild(makeAddButton(fig.dataset.add, price));
    });
    // the short menu: every row has one name and one price
    document.querySelectorAll(".item:not([data-cf])").forEach(function (row) {
      row.dataset.cf = "1";
      var n = row.querySelector(".item-name"), p = priceOf((row.querySelector(".item-price") || {}).textContent);
      if (n && p != null) row.querySelector(".item-top").appendChild(makeAddButton(n.textContent.trim(), p));
    });
    // signature cards with a single price ("From ₹…" cards point to the menu instead)
    var SIG = { "Cappuccino": "Cappuccino", "White sauce pasta": "White Sauce Pasta", "Crispy corn": "Crispy Corn" };
    document.querySelectorAll(".sig-card:not([data-cf])").forEach(function (card) {
      card.dataset.cf = "1";
      var h = card.querySelector("h3"), pr = card.querySelector(".sig-price > span");
      var name = card.dataset.dish || (h && SIG[h.textContent.trim()]), p = pr && !/from/i.test(pr.textContent) ? priceOf(pr.textContent) : null;
      if (name && p != null) pr.parentNode.insertBefore(makeAddButton(name, p), pr.nextSibling);
    });
  }

  // another tab (or the other page) changed the order: show the same thing here
  window.addEventListener("storage", function (e) {
    if (e.key !== STORE_KEY || !btn) return;
    order = load();
    reconcile();
    render();
  });

  // ---------- start once the menu has rendered, and keep up with re-renders ----------
  function start() {
    if (!document.getElementById("root")) {
      // home page
      if (!document.querySelector("[data-add], .item")) return;
      buildBasket();
      decorateHome();
      reconcile();
      return;
    }
    // setTimeout rather than requestAnimationFrame: rAF pauses in background tabs
    if (!document.querySelector(".dish-row")) return setTimeout(start, 50);
    if (location.hash === "#order") setTimeout(function () { if (order.length) openDrawer(); }, 400);
    buildFilter();
    buildBasket();
    decorate();
    reconcile();
    var again = function () { buildFilter(); decorate(); };
    if (CF.onMenuRender) CF.onMenuRender(again);
  }
  start();
})();
