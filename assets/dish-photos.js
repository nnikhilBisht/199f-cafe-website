/* 199°F Cafe: a small photo next to every dish that has one, on the menu page (.dish-row)
   and in the home page menu (.item). Keeps up with the menu page re-rendering. */
(function () {
  "use strict";
  var PHOTOS = {
    "Cappuccino": ["199f/cappuccino.webp", "A cappuccino with 199°F drawn in the foam"],
    "Classic Mint Mojito": ["illustrative/mint-mojito.webp", "Illustrative photo: a mint mojito with lime and mint leaves"],
    "Oreo Shake": ["illustrative/oreo-shake.webp", "Illustrative photo: an Oreo shake topped with cream and crushed biscuits in a jar"],
    "Plain Pizza": ["199f/plain-pizza.webp", "A plain cheese pizza in a skillet"],
    "Veg Pizza": ["199f/veg-pizza.webp", "A veg pizza with peppers and onion in a skillet"],
    "White Sauce Pasta": ["199f/white-pasta.webp", "Creamy white sauce pasta with olives and jalapeños"],
    "Gravy Manchurian": ["199f/manchurian.webp", "Gravy manchurian with onion rings in a white bowl"],
    "Chowmein": ["199f/chowmein.webp", "A bowl of chowmein with onion rings"],
    "Salted Fries": ["199f/fries.webp", "A bowl of salted fries"],
    "Thread Paneer": ["199f/thread-paneer.webp", "Crispy thread paneer sticks with two dips"]
  };

  function thumb(name) {
    var p = PHOTOS[name];
    if (!p) return null;
    var wrap = document.createElement("span");
    wrap.className = "dish-thumb";
    var img = document.createElement("img");
    img.src = "./photos/" + p[0];
    img.alt = p[1];
    img.loading = "lazy";
    img.width = 96; img.height = 96;
    wrap.appendChild(img);
    return wrap;
  }

  function apply() {
    // menu page rows (React)
    document.querySelectorAll(".dish-row:not([data-thumb])").forEach(function (row) {
      row.dataset.thumb = "1";
      var n = row.querySelector(".dish-name");
      if (!n) return;
      var name = (n.firstChild && n.firstChild.nodeType === 3 ? n.firstChild.data : n.textContent).replace(/,\s*a guest favourite$/i, "").trim();
      var t = thumb(name);
      if (t) { row.classList.add("has-thumb"); row.insertBefore(t, row.firstChild); }
    });
    // home page menu rows
    document.querySelectorAll(".item:not([data-thumb])").forEach(function (row) {
      row.dataset.thumb = "1";
      var n = row.querySelector(".item-name");
      var t = n && thumb(n.textContent.trim());
      if (t) { row.classList.add("has-thumb"); row.insertBefore(t, row.firstChild); }
    });
  }

  function start() {
    if (window.CF && CF.onMenuRender) CF.onMenuRender(apply); else apply();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
