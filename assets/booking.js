/* 199°F Cafe: table booking form.
   Checks the details in the browser, then hands the request to the cafe on WhatsApp.
   There is no server: the cafe confirms the table by replying on WhatsApp. */
(function () {
  "use strict";

  var CF = window.CF || {};
  var CAFE_WHATSAPP = (CF.info && CF.info.whatsapp) || "919816584626";
  // Opening hours in minutes after midnight IST, Sunday to Saturday (Mon 11–9:30, Tue 11–10, otherwise 10–9:45)
  var HOURS = (CF.info && CF.info.hours) || [[600, 1305], [660, 1290], [660, 1320], [600, 1305], [600, 1305], [600, 1305], [600, 1305]];
  function dayOf(iso) { return new Date(iso + "T00:00:00Z").getUTCDay(); }
  function openMin(iso) { return HOURS[dayOf(iso)][0]; }
  // Last table about 45 minutes before closing, on the half hour
  function lastTableMin(iso) { return Math.floor((HOURS[dayOf(iso)][1] - 45) / 30) * 30; }
  var STEP_MIN = 30;
  var LEAD_MIN = 30;                          // earliest booking: 30 minutes from now
  var MAX_DAYS_AHEAD = 60;
  var MIN_GUESTS = 1, MAX_GUESTS = 20;

  var form = document.getElementById("book-form");
  if (!form) return;
  var done = document.getElementById("book-done");
  var nameEl = document.getElementById("bk-name");
  var phoneEl = document.getElementById("bk-phone");
  var dateEl = document.getElementById("bk-date");
  var timeEl = document.getElementById("bk-time");
  var guestsEl = document.getElementById("bk-guests");
  var occasionEl = document.getElementById("bk-occasion");
  var notesEl = document.getElementById("bk-notes");
  var guests = 2;

  // ----- Dates are worked out in Solan time (IST), whatever the visitor's clock says
  function nowInIST() {
    var d = new Date();
    var utc = d.getTime() + d.getTimezoneOffset() * 60000;
    return new Date(utc + 5.5 * 3600000);
  }
  function isoDate(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function labelForMinutes(m) {
    var h = Math.floor(m / 60), min = m % 60;
    var suffix = h >= 12 ? "pm" : "am";
    var h12 = ((h + 11) % 12) + 1;
    return h12 + ":" + String(min).padStart(2, "0") + " " + suffix;
  }
  function prettyDate(iso) {
    var p = iso.split("-").map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  }

  // ----- Date limits: today (or tomorrow if today's slots are gone) up to 60 days ahead
  var now = nowInIST();
  var today = isoDate(now);
  var latest = new Date(now.getTime() + MAX_DAYS_AHEAD * 86400000);
  var nowMin = now.getHours() * 60 + now.getMinutes();
  var firstDay = nowMin + LEAD_MIN > lastTableMin(today) ? isoDate(new Date(now.getTime() + 86400000)) : today;
  dateEl.min = firstDay;
  dateEl.max = isoDate(latest);
  dateEl.value = firstDay;

  // ----- Time slots for the chosen day; past slots today are left out
  function fillTimes() {
    var keep = timeEl.value;
    var earliest = openMin(dateEl.value || today);
    if (dateEl.value === today) {
      var t = nowInIST();
      var soon = t.getHours() * 60 + t.getMinutes() + LEAD_MIN;
      earliest = Math.max(earliest, Math.ceil(soon / STEP_MIN) * STEP_MIN);
    }
    timeEl.innerHTML = '<option value="">Pick a time</option>';
    for (var m = earliest, last = lastTableMin(dateEl.value || today); m <= last; m += STEP_MIN) {
      var opt = document.createElement("option");
      opt.value = labelForMinutes(m);
      opt.textContent = labelForMinutes(m);
      timeEl.appendChild(opt);
    }
    if ([].some.call(timeEl.options, function (o) { return o.value === keep; })) timeEl.value = keep;
  }
  fillTimes();
  dateEl.addEventListener("change", function () { fillTimes(); check(dateEl); });

  // ----- Guests stepper
  form.querySelectorAll(".stepper button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      guests = Math.min(MAX_GUESTS, Math.max(MIN_GUESTS, guests + Number(btn.dataset.step)));
      guestsEl.textContent = guests;
      guestsEl.classList.remove("bump");
      void guestsEl.offsetWidth;
      guestsEl.classList.add("bump");
    });
  });

  // ----- Phone: keep digits only, show as 98765 43210
  phoneEl.addEventListener("input", function () {
    var digits = phoneEl.value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10})/, "").slice(0, 10);
    phoneEl.value = digits.length > 5 ? digits.slice(0, 5) + " " + digits.slice(5) : digits;
  });

  // ----- Validation rules: each returns an error message, or "" when the field is fine
  var rules = {
    "bk-name": function () {
      var v = nameEl.value.trim();
      if (!v) return "Enter your name.";
      if (v.replace(/[^A-Za-zऀ-ॿ]/g, "").length < 2) return "Enter at least 2 letters.";
      return "";
    },
    "bk-phone": function () {
      var d = phoneEl.value.replace(/\D/g, "");
      if (!d) return "Enter your mobile number so the cafe can confirm.";
      if (!/^[6-9]\d{9}$/.test(d)) return "Enter a 10-digit Indian mobile number.";
      return "";
    },
    "bk-date": function () {
      var v = dateEl.value;
      if (!v) return "Pick a date.";
      if (v < dateEl.min) return "Pick today or a later date.";
      if (v > dateEl.max) return "Bookings open up to " + MAX_DAYS_AHEAD + " days ahead.";
      return "";
    },
    "bk-time": function () {
      if (!timeEl.value) return timeEl.options.length > 1 ? "Pick a time." : "No more tables today. Try tomorrow.";
      return "";
    }
  };

  function check(el) {
    var msg = rules[el.id] ? rules[el.id]() : "";
    var out = document.getElementById(el.id + "-err");
    if (out) out.textContent = msg;
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    el.closest(".field").classList.toggle("has-error", !!msg);
    return !msg;
  }
  [nameEl, phoneEl, dateEl, timeEl].forEach(function (el) {
    el.addEventListener("blur", function () { if (el.value) check(el); });
    el.addEventListener("input", function () { if (el.getAttribute("aria-invalid") === "true") check(el); });
    el.addEventListener("change", function () { if (el.getAttribute("aria-invalid") === "true") check(el); });
  });

  // ----- Submit: validate everything, then build the WhatsApp message
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var fields = [nameEl, phoneEl, dateEl, timeEl];
    var ok = fields.map(check).every(Boolean);
    if (!ok) {
      var first = fields.find(function (f) { return f.getAttribute("aria-invalid") === "true"; });
      first.focus();
      form.classList.remove("shake");
      void form.offsetWidth;
      form.classList.add("shake");
      return;
    }
    var seat = form.querySelector('input[name="seat"]:checked').value;
    var details = [
      ["Name", nameEl.value.trim()],
      ["Mobile", "+91 " + phoneEl.value.trim()],
      ["Date", prettyDate(dateEl.value)],
      ["Time", timeEl.value],
      ["Guests", String(guests)],
      ["Seating", seat]
    ];
    if (occasionEl.value) details.push(["Occasion", occasionEl.value]);
    if (notesEl.value.trim()) details.push(["Notes", notesEl.value.trim()]);

    var text = "Hello 199°F Cafe! I'd like to book a table.\n\n" +
      details.map(function (d) { return d[0] + ": " + d[1]; }).join("\n") +
      "\n\nPlease confirm. Thank you!";
    var url = "https://wa.me/" + CAFE_WHATSAPP + "?text=" + encodeURIComponent(text);

    document.getElementById("bk-done-name").textContent = nameEl.value.trim().split(/\s+/)[0];
    var summary = document.getElementById("book-summary");
    summary.innerHTML = "";
    details.forEach(function (d) {
      var dt = document.createElement("dt"); dt.textContent = d[0];
      var dd = document.createElement("dd"); dd.textContent = d[1];
      summary.append(dt, dd);
    });
    document.getElementById("bk-wa-link").href = url;

    form.hidden = true;
    done.hidden = false;
    done.classList.add("is-shown");
    done.focus();
    window.open(url, "_blank", "noopener");
  });

  document.getElementById("bk-again").addEventListener("click", function () {
    done.hidden = true;
    done.classList.remove("is-shown");
    form.hidden = false;
    nameEl.focus();
  });
})();
