/* LANE 02/12 — HERO · NK Smile
   - Kinetic headline split + reveal
   - Live IST open-status with SPLIT sessions (Mon–Sat 10–1 + 5:30–10, Sun 10–1)
   - Magnetic CTA (2D translate only, NO 3D — Sir 24 Dec 11:18 IST), single rAF lerp loop
   Pure status logic is exposed as window.NKSmileHeroStatus.compute(day, minutes)
   day: 0=Sunday … 6=Saturday · minutes: minutes since midnight IST. */
(function () {
  "use strict";

  /* ---------- pure open-status logic (no DOM, unit-testable) ---------- */
  var SESSIONS = {
    0: [[600, 780]],                    /* Sun:      10:00–13:00 */
    1: [[600, 780], [1050, 1320]],      /* Mon–Sat:  10:00–13:00 + 17:30–22:00 */
    2: [[600, 780], [1050, 1320]],
    3: [[600, 780], [1050, 1320]],
    4: [[600, 780], [1050, 1320]],
    5: [[600, 780], [1050, 1320]],
    6: [[600, 780], [1050, 1320]]
  };

  function fmt(mins) {
    var h24 = Math.floor(mins / 60), m = mins % 60;
    var suffix = h24 >= 12 ? "PM" : "AM";
    var h = h24 % 12; if (h === 0) h = 12;
    return h + (m ? ":" + (m < 10 ? "0" : "") + m : "") + " " + suffix;
  }

  function compute(day, minutes) {
    var today = SESSIONS[day] || [];
    var i, s;
    for (i = 0; i < today.length; i++) {
      s = today[i];
      if (minutes >= s[0] && minutes < s[1]) {
        return { state: "open", open: true,
                 label: "Open now",
                 detail: "closes " + fmt(s[1]) + " · Triplicane, Chennai 600005" };
      }
      if (minutes < s[0]) {
        var lunch = i > 0; /* second session today = afternoon reopening */
        return { state: lunch ? "soon" : "closed", open: false,
                 label: lunch ? "Lunch break" : "Closed now",
                 detail: (lunch ? "Reopens " : "Opens today ") + fmt(s[0]) +
                         " · Triplicane, Chennai 600005" };
      }
    }
    var tomorrow = SESSIONS[(day + 1) % 7];
    return { state: "closed", open: false,
             label: "Closed now",
             detail: "Opens tomorrow " + fmt(tomorrow[0][0]) +
                     " · Triplicane, Chennai 600005" };
  }

  function nowIST() {
    /* Wall-clock in Asia/Kolkata regardless of visitor timezone. */
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata", weekday: "short",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date());
    var map = {};
    parts.forEach(function (p) { map[p.type] = p.value; });
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: days[map.weekday],
             minutes: (parseInt(map.hour, 10) % 24) * 60 + parseInt(map.minute, 10) };
  }

  var api = { compute: compute, nowIST: nowIST, SESSIONS: SESSIONS };
  if (typeof window !== "undefined") window.NKSmileHeroStatus = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;

  var hero = document.querySelector(".nk-hero");
  if (!hero) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ---------- kinetic headline: split into chars (keeps <em> dot intact) ---------- */
  hero.querySelectorAll("[data-split]").forEach(function (el) {
    var nodes = Array.prototype.slice.call(el.childNodes);
    el.textContent = "";
    var idx = 0;
    nodes.forEach(function (node) {
      var text = node.textContent;
      var wrap = node.nodeType === 1 ? node.cloneNode(false) : null;
      var target = wrap || el;
      text.split("").forEach(function (ch) {
        var span = document.createElement("span");
        span.className = "nk-char";
        span.style.setProperty("--i", idx++);
        span.textContent = ch === " " ? "\u00A0" : ch;
        target.appendChild(span);
      });
      if (wrap) el.appendChild(wrap);
    });
  });

  /* ---------- reveal on first paint / intersection ---------- */
  function reveal() { hero.classList.add("is-in"); }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { reveal(); io.disconnect(); }
    }, { threshold: 0.12 });
    io.observe(hero);
    /* hero is above the fold — never leave it hidden if IO is slow */
    setTimeout(reveal, 350);
  } else { reveal(); }

  /* ---------- live status pill ---------- */
  var pill = hero.querySelector(".nk-status");
  var labelEl = hero.querySelector("[data-status-label]");
  var detailEl = hero.querySelector("[data-status-detail]");
  function paintStatus() {
    if (!pill || !labelEl || !detailEl) return;
    var t = nowIST();
    var r = compute(t.day, t.minutes);
    pill.setAttribute("data-state", r.state);
    labelEl.textContent = r.label;
    detailEl.textContent = r.detail;
  }
  paintStatus();
  setInterval(paintStatus, 30000);

  /* ---------- magnetic CTA: 2D translate lerp only (NO 3D) ---------- */
  if (reduced || !finePointer) return;
  var cta = hero.querySelector(".nk-magnetic");
  if (!cta) return;
  var mag = { x: 0, y: 0, tx: 0, ty: 0 };
  var running = false;
  function frame() {
    mag.x += (mag.tx - mag.x) * 0.16;
    mag.y += (mag.ty - mag.y) * 0.16;
    cta.style.transform =
      "translate(" + mag.x.toFixed(1) + "px," + mag.y.toFixed(1) + "px)";
    if (Math.abs(mag.tx - mag.x) < 0.1 && Math.abs(mag.ty - mag.y) < 0.1) {
      running = false; return;
    }
    requestAnimationFrame(frame);
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
  cta.addEventListener("pointermove", function (e) {
    var r = cta.getBoundingClientRect();
    mag.tx = (e.clientX - (r.left + r.width / 2)) * 0.32;
    mag.ty = (e.clientY - (r.top + r.height / 2)) * 0.42;
    kick();
  }, { passive: true });
  cta.addEventListener("pointerleave", function () {
    mag.tx = 0; mag.ty = 0; kick();
  });
})();
