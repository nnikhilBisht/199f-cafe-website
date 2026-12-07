/* 199°F Cafe menu page: an opening laid out like the cover and contents page of a printed menu.
   Left: the cover (name, "Menu", opening hours). Right: the contents, one line per section (I to VII).
   Middle: a tilted photo that changes to the section you point at, like flipping through prints.
   It sits beside the React-built header card, which is hidden by CSS, so the React build stays untouched. */
(function () {
  "use strict";

  var PHOTOS = {
    "coffee-tea": ["./photos/199f/cappuccino.webp", "Cappuccino"],
    "cold-drinks": ["./photos/199f/balcony-coffee-valley.webp", "Iced coffee on the balcony"],
    "pizza-pasta": ["./photos/199f/veg-pizza.webp", "Veg pizza"],
    "chinese": ["./photos/199f/manchurian.webp", "Gravy manchurian"],
    "snacks": ["./photos/199f/grilled-sandwich.webp", "Grilled sandwich"],
    "bakery": ["./photos/199f/chocolate-dessert.webp", "Something sweet"]
  };
  var ANGLES = [-5, 4, -3, 6, -4, 3, -6];
  var ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Hours in minutes after midnight IST, Sunday to Saturday
  var HOURS = (window.CF && CF.info && CF.info.hours) || [[600, 1305], [660, 1290], [660, 1320], [600, 1305], [600, 1305], [600, 1305], [600, 1305]];
  function ist() { return new Date(Date.now() + 330 * 60000); }
  function isOpen() {
    var d = ist(), m = d.getUTCHours() * 60 + d.getUTCMinutes(), h = HOURS[d.getUTCDay()];
    return m >= h[0] && m < h[1];
  }
  function opensLabel() {
    var d = ist(), m = d.getUTCHours() * 60 + d.getUTCMinutes(), h = HOURS[d.getUTCDay()];
    var o = m < h[0] ? h[0] : HOURS[(d.getUTCDay() + 1) % 7][0];
    return (m < h[0] ? "opens " : "opens tomorrow ") + (o / 60) + " am";
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function build(section) {
    if (section.querySelector(".cf-mhero")) return;
    var cats = Array.prototype.map.call(document.querySelectorAll(".category-bar a[href^='#']"), function (a) {
      return { id: a.getAttribute("href").slice(1), name: a.textContent.trim() };
    }).filter(function (c) { return PHOTOS[c.id]; });
    if (!cats.length) return;
    var open = isOpen();

    var rows = cats.map(function (c, i) {
      return '<li><a class="cf-row" href="#' + c.id + '" data-i="' + i + '">' +
        '<span class="cf-row-num">' + ROMAN[i] + '</span>' +
        '<span class="cf-row-name">' + esc(c.name) + '</span>' +
        '<span class="cf-row-leader" aria-hidden="true"></span>' +
        '<img class="cf-row-thumb" src="' + PHOTOS[c.id][0] + '" alt="" loading="lazy" style="--r:' + ANGLES[i % 7] + 'deg">' +
        '<span class="cf-row-arrow" aria-hidden="true">→</span></a></li>';
    }).join("");

    var wrap = document.createElement("div");
    wrap.className = "cf-mhero container";
    wrap.innerHTML =
      '<div class="cf-cover">' +
        '<p class="cf-cover-kicker">199°F Cafe · Mall Road, Solan</p>' +
        '<h1 class="cf-cover-title" id="cf-menu-title">Menu</h1>' +
        '<p class="cf-cover-rule" aria-hidden="true"><span></span>✦<span></span></p>' +
        '<p class="cf-cover-line">Coffee, pizza, pasta, Chinese and snacks.<br>Open daily from 10 am (Mon–Tue from 11 am).</p>' +
        '<p class="cf-cover-status' + (open ? " is-open" : "") + '"><span class="cf-dot" aria-hidden="true"></span>' + (open ? "Open now" : "Closed now · " + opensLabel()) + '</p>' +
        '<p class="cf-cover-actions"><a class="button button-zomato" href="https://www.zomato.com/solan/199f-cafe-solan-locality/order" target="_blank" rel="noopener noreferrer"><span class="zomato-dot" aria-hidden="true"></span>Order on Zomato<span class="cf-sr"> (opens Zomato in a new tab)</span></a></p>' +
      '</div>' +
      '<div class="cf-deck" aria-hidden="true">' +
        '<figure class="cf-deck-card"><img src="' + PHOTOS[cats[0].id][0] + '" alt=""><figcaption>' + esc(PHOTOS[cats[0].id][1]) + '</figcaption></figure>' +
      '</div>' +
      '<nav class="cf-contents" aria-label="Menu sections">' +
        '<p class="cf-contents-label">Contents</p>' +
        '<ol>' + rows + '</ol>' +
        '<a class="cf-contents-book" href="./#book">Prefer to sit in? Book a table <span aria-hidden="true">→</span></a>' +
      '</nav>';

    var old = section.querySelector(".menu-card");
    if (old) { old.setAttribute("aria-hidden", "true"); old.setAttribute("inert", ""); var h = old.querySelector("h1"); if (h) h.removeAttribute("id"); }
    section.setAttribute("aria-labelledby", "cf-menu-title");
    section.classList.add("cf-has-hero");
    section.insertBefore(wrap, old || section.firstChild);

    // Photo deck: shows the section you point at (or cycles slowly on its own)
    var card = wrap.querySelector(".cf-deck-card"), img = card.querySelector("img"), cap = card.querySelector("figcaption");
    var links = wrap.querySelectorAll(".cf-row");
    var current = -1, hovering = false;
    // Warm the cache so the swap is instant
    cats.forEach(function (c) { var i = new Image(); i.src = PHOTOS[c.id][0]; });
    function show(i) {
      if (i === current) return;
      current = i;
      links.forEach(function (l, n) { l.classList.toggle("is-current", n === i); });
      card.style.setProperty("--r", ANGLES[i % 7] + "deg");
      if (reduce) { img.src = PHOTOS[cats[i].id][0]; cap.textContent = PHOTOS[cats[i].id][1]; return; }
      card.classList.remove("is-swap"); void card.offsetWidth; card.classList.add("is-swap");
      setTimeout(function () { img.src = PHOTOS[cats[i].id][0]; cap.textContent = PHOTOS[cats[i].id][1]; }, 180);
    }
    show(0);
    if (!wrap.querySelector(".cf-deck").offsetParent) links[0].classList.remove("is-current");
    links.forEach(function (l, i) {
      l.addEventListener("mouseenter", function () { hovering = true; show(i); });
      l.addEventListener("focus", function () { show(i); });
      l.addEventListener("click", function (e) {
        var target = document.getElementById(cats[i].id);
        if (!target) return;
        e.preventDefault();
        var y = target.getBoundingClientRect().top + window.scrollY - 150;
        window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
        history.replaceState(null, "", "#" + cats[i].id);
      });
    });
    wrap.querySelector(".cf-contents ol").addEventListener("mouseleave", function () { hovering = false; });
    var deck = wrap.querySelector(".cf-deck");
    // Cycle through the photos only where the photo deck is on screen (wide screens)
    if (!reduce) setInterval(function () { if (!hovering && !document.hidden && deck.offsetParent) show((current + 1) % cats.length); }, 3600);
  }

  function start(tries) {
    var section = document.querySelector(".menu-hero");
    if (section && document.querySelector(".category-bar a")) return build(section);
    if (tries < 200) setTimeout(function () { start(tries + 1); }, 50);
  }
  start(0);
})();
