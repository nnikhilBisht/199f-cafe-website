/* 199°F Cafe: shared core, loaded before every other script on both pages.
   - CF.info:   the cafe's contact number and opening hours, kept in one place.
   - CF.onMenuRender(fn): runs fn now and again after the React menu re-renders
     (search, filters). One debounced MutationObserver serves every add-on script,
     instead of one observer each. On the home page (no React root) fn runs once. */
(function () {
  "use strict";
  var CF = window.CF = window.CF || {};

  CF.info = {
    name: "199°F Cafe",
    whatsapp: "919816584626",          // +91 98165 84626
    phoneDisplay: "+91 98165 84626",
    // Opening hours as listed on Google Maps (December 2026), in minutes after
    // midnight IST, Sunday to Saturday: Wed–Sun 10:00–21:45, Mon 11:00–21:30, Tue 11:00–22:00
    hours: [[600, 1305], [660, 1290], [660, 1320], [600, 1305], [600, 1305], [600, 1305], [600, 1305]]
  };

  var callbacks = [], observer = null, timer = 0;
  function runAll() {
    timer = 0;
    for (var i = 0; i < callbacks.length; i++) {
      try { callbacks[i](); } catch (e) { if (window.console) console.error("[199F]", e); }
    }
  }
  function watch() {
    var root = document.getElementById("root");
    if (!root || observer) return;
    observer = new MutationObserver(function () {
      // setTimeout, not requestAnimationFrame: rAF pauses in background tabs
      if (!timer) timer = setTimeout(runAll, 30);
    });
    observer.observe(root, { childList: true, subtree: true });
  }
  CF.onMenuRender = function (fn) {
    callbacks.push(fn);
    try { fn(); } catch (e) { if (window.console) console.error("[199F]", e); }
    watch();
  };
})();
