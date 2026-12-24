/* ============================================================
   NK SMILE DENTAL CLINIC, CHENNAI — LANE 8/12
   Gallery / Reviews / Smile Tools  (vanilla JS, zero deps)
   ------------------------------------------------------------
   Locked facts: 5.0★ · 308 reviews · 5★303 4★3 3★1 2★0 1★1
   Phone: 098408 62273 · Hours: Mon–Sat 10–1 + 5:30–10 PM, Sun 10–1 (IST)
   Honesty rules baked in: no fake booking, no invented prices,
   no diagnosis, breakdown never hidden.
   Usage: <script src="lane08-tools.js" defer></script>
          NKTools.initAll();  // or per-tool init, see each module
   Element IDs (all optional — missing ones are skipped):
     #nk-gallery  #nk-gallery-filters  #nk-breakdown
     #nk-themes   #nk-finder  #nk-assessment  #nk-symptoms
     #nk-planner  #nk-cost   #nk-search (input) #nk-search-results
   ============================================================ */
(function (global) {
  "use strict";

  var CLINIC = {
    name: "NK Smile Dental Clinic, Chennai",
    phoneDisplay: "098408 62273",
    phoneHref: "tel:+919840862273",
    rating: 5.0,
    reviewCount: 308,
    breakdown: { 5: 303, 4: 3, 3: 1, 2: 0, 1: 1 },
    /* minutes from midnight, [open, close] sessions per JS day (0=Sun) */
    hours: {
      0: [[600, 780]],                    /* Sun 10:00–13:00 */
      1: [[600, 780], [1050, 1320]],      /* Mon–Sat 10–13, 17:30–22 */
      2: [[600, 780], [1050, 1320]],
      3: [[600, 780], [1050, 1320]],
      4: [[600, 780], [1050, 1320]],
      5: [[600, 780], [1050, 1320]],
      6: [[600, 780], [1050, 1320]]
    },
    hoursText: "Mon–Sat 10:00 AM–1:00 PM & 5:30–10:00 PM · Sun 10:00 AM–1:00 PM"
  };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtTime(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    var ap = h >= 12 ? "PM" : "AM", h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + (m ? ":" + String(m).padStart(2, "0") : "") + " " + ap;
  }
  function callBtn(label) {
    var a = el("a", "nk-btn nk-btn-call", label || ("Call " + CLINIC.phoneDisplay));
    a.href = CLINIC.phoneHref;
    return a;
  }

  /* ---------------- OPEN-NOW / SPLIT HOURS (Asia/Kolkata IST,
     never visitor-local; evening close 22:00 / 10 PM) ---------------- */
  function clinicStatus(now) {
    now = now || new Date();
    var parts = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata",
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now).forEach(function (p) { parts[p.type] = p.value; });
    var day = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(parts.weekday);
    var mins = (parseInt(parts.hour, 10) % 24) * 60 + parseInt(parts.minute, 10);
    var sessions = CLINIC.hours[day], i, s;
    for (i = 0; i < sessions.length; i++) {
      s = sessions[i];
      if (mins >= s[0] && mins < s[1])
        return { open: true, closesAt: s[1],
          message: "Open now — closes " + fmtTime(s[1]) + " (Chennai time)." };
      if (mins < s[0])
        return { open: false, opensAt: s[0], opensDayOffset: 0,
          message: "Closed right now. We reopen today at " + fmtTime(s[0]) + " (Chennai time)." };
    }
    var next = CLINIC.hours[(day + 1) % 7][0][0];
    var nextDay = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][(day + 1) % 7];
    return { open: false, opensAt: next, opensDayOffset: 1,
      message: "Closed right now. We reopen " + nextDay + " at " + fmtTime(next) + " (Chennai time)." };
  }

  /* ---------------- GALLERY: FILTERS + LIGHTBOX ---------------- */
  var gallery = {
    init: function (opts) {
      opts = opts || {};
      var grid = document.querySelector(opts.selector || "#nk-gallery");
      if (!grid) return;
      var tiles = Array.prototype.slice.call(grid.querySelectorAll(".nk-tile"));
      var bar = document.querySelector(opts.filterSelector || "#nk-gallery-filters");
      if (bar) {
        var cats = [["all", "All"]];
        tiles.forEach(function (t) {
          var c = t.getAttribute("data-cat");
          if (c && !cats.some(function (x) { return x[0] === c; }))
            cats.push([c, t.getAttribute("data-cat-label") || c]);
        });
        cats.forEach(function (pair, idx) {
          var count = pair[0] === "all" ? tiles.length :
            tiles.filter(function (t) { return t.getAttribute("data-cat") === pair[0]; }).length;
          var b = el("button", "nk-filter", pair[1] + " (" + count + ")");
          b.type = "button";
          b.setAttribute("aria-pressed", idx === 0 ? "true" : "false");
          b.addEventListener("click", function () {
            bar.querySelectorAll(".nk-filter").forEach(function (x) {
              x.setAttribute("aria-pressed", "false"); });
            b.setAttribute("aria-pressed", "true");
            tiles.forEach(function (t) {
              t.hidden = !(pair[0] === "all" || t.getAttribute("data-cat") === pair[0]);
            });
          });
          bar.appendChild(b);
        });
      }
      /* Lightbox */
      var visible = function () { return tiles.filter(function (t) { return !t.hidden; }); };
      var idx = 0, lastFocus = null;
      var box = el("div", "nk-lightbox");
      box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
      box.hidden = true;
      box.innerHTML =
        '<button type="button" class="nk-lb-close" aria-label="Close">&times;</button>' +
        '<button type="button" class="nk-lb-prev" aria-label="Previous photo">&#8249;</button>' +
        '<figure class="nk-lb-fig"><img class="nk-lb-img" alt="">' +
        '<figcaption class="nk-lb-cap"></figcaption></figure>' +
        '<button type="button" class="nk-lb-next" aria-label="Next photo">&#8250;</button>' +
        '<div class="nk-lb-count" aria-live="polite"></div>';
      document.body.appendChild(box);
      var img = box.querySelector(".nk-lb-img"), cap = box.querySelector(".nk-lb-cap"),
          count = box.querySelector(".nk-lb-count");
      function show(i) {
        var list = visible(); if (!list.length) return;
        idx = (i + list.length) % list.length;
        var t = list[idx], src = t.querySelector("img");
        if (src) { img.src = src.getAttribute("data-full") || src.currentSrc || src.src;
          img.alt = src.alt || ""; }
        [-1, 1].forEach(function (d) {
          var n = list[(idx + d + list.length) % list.length],
              ni = n && n.querySelector("img");
          if (ni && ni.getAttribute("data-full")) {
            var p = new Image(); p.src = ni.getAttribute("data-full"); } });
        cap.textContent = t.getAttribute("data-caption") ||
          (t.querySelector("figcaption") || {}).textContent || "";
        count.textContent = (idx + 1) + " / " + list.length;
        box.setAttribute("aria-label", cap.textContent || "Gallery photo");
      }
      function open(tile) {
        lastFocus = document.activeElement;
        box.hidden = false; document.body.style.overflow = "hidden";
        show(visible().indexOf(tile));
        box.querySelector(".nk-lb-close").focus();
      }
      function close() {
        box.hidden = true; document.body.style.overflow = "";
        if (lastFocus) lastFocus.focus();
      }
      tiles.forEach(function (t) {
        t.setAttribute("tabindex", "0"); t.setAttribute("role", "button");
        t.addEventListener("click", function () { open(t); });
        t.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(t); } });
      });
      box.querySelector(".nk-lb-close").addEventListener("click", close);
      box.querySelector(".nk-lb-prev").addEventListener("click", function () { show(idx - 1); });
      box.querySelector(".nk-lb-next").addEventListener("click", function () { show(idx + 1); });
      box.addEventListener("click", function (e) { if (e.target === box) close(); });
      document.addEventListener("keydown", function (e) {
        if (box.hidden) return;
        if (e.key === "Escape") close();
        if (e.key === "ArrowLeft") show(idx - 1);
        if (e.key === "ArrowRight") show(idx + 1);
        if (e.key === "Tab") { /* simple focus trap */
          var f = box.querySelectorAll("button");
          var first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
      var tx = null;
      box.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
      box.addEventListener("touchend", function (e) {
        if (tx == null) return;
        var dx = e.changedTouches[0].clientX - tx;
        if (Math.abs(dx) > 48) show(idx + (dx < 0 ? 1 : -1));
        tx = null;
      }, { passive: true });
    }
  };

  /* ---------------- REVIEWS: BREAKDOWN + THEMES ---------------- */
  var reviews = {
    themes: [
      { id: "gentle", title: "Gentle, pain-conscious treatment",
        says: "What patients commonly say: they came in nervous and the treatment felt gentle.",
        means: "Reviewers describe gentle, pain-conscious care. Tell us on the call if you're anxious and ask how comfort is managed for your treatment.",
        links: [["Root canal treatment", "/treatments/root-canal.html"], ["Tooth extraction", "/treatments/tooth-extraction.html"]] },
      { id: "clear", title: "Clear explanations",
        says: "What patients commonly say: every step and cost was explained before treatment started.",
        means: "You hear your options, what each involves, and the estimate first — then you decide. No treatment begins on a surprise.",
        links: [["All treatments", "/treatments.html"], ["Cost guidance", "/smile-tools.html"]] },
      { id: "kind", title: "Kind, patient care",
        says: "What patients commonly say: unhurried, listened to, treated gently — including elders and anxious patients.",
        means: "Bring your questions; there's time for them. If a family member should join the discussion, bring them along.",
        links: [["About the clinic", "/about.html"], ["Plan your visit", "/appointment.html"]] },
      { id: "hygienic", title: "Hygienic clinic",
        says: "What patients commonly say: clean rooms and visibly careful hygiene.",
        means: "Cleanliness is praised across reviews. Gallery imagery is illustrative — visit during clinic hours and look for yourself.",
        links: [["Gallery", "/gallery.html"], ["Cleaning & polishing", "/treatments/cleaning-and-scaling.html"]] },
      { id: "affordable", title: "Affordable, fair pricing",
        says: "What patients commonly say: pricing felt fair and was discussed upfront.",
        means: "Exact cost depends on examination and materials, so we estimate before starting and explain options at different price points where clinically sensible.",
        links: [["Cost guidance", "/smile-tools.html"], ["Crowns & bridges", "/treatments/crowns-and-bridges.html"]] }
    ],
    renderBreakdown: function (target) {
      var host = typeof target === "string" ? document.querySelector(target) : target;
      if (!host) return;
      var total = CLINIC.reviewCount, html =
        '<div class="nk-rating-head"><strong>' + CLINIC.rating.toFixed(1) +
        ' ★</strong> <span>' + total + ' reviews</span></div>';
      [5, 4, 3, 2, 1].forEach(function (star) {
        var n = CLINIC.breakdown[star], pct = Math.round(n / total * 1000) / 10;
        html += '<div class="nk-bar-row" aria-label="' + star + ' star: ' + n + ' reviews">' +
          '<span class="nk-bar-star">' + star + '★</span>' +
          '<span class="nk-bar-track"><span class="nk-bar-fill" style="width:' +
          Math.max(pct, n ? 1.5 : 0) + '%"></span></span>' +
          '<span class="nk-bar-n">' + n + '</span></div>';
      });
      html += '<p class="nk-bar-note">Full breakdown shown — including the 3-star and ' +
        '1-star reviews. Ratings change as new reviews arrive.</p>';
      host.innerHTML = html;
    },
    renderThemes: function (target) {
      var host = typeof target === "string" ? document.querySelector(target) : target;
      if (!host) return;
      reviews.themes.forEach(function (th) {
        var card = el("div", "nk-theme");
        var btn = el("button", "nk-theme-btn", th.title);
        btn.type = "button"; btn.setAttribute("aria-expanded", "false");
        var panel = el("div", "nk-theme-panel"); panel.hidden = true;
        panel.innerHTML = "<p><em>" + esc(th.says) + "</em></p><p>" + esc(th.means) + "</p>" +
          '<p class="nk-theme-links">' + th.links.map(function (l) {
            return '<a href="' + l[1] + '">' + esc(l[0]) + "</a>"; }).join(" · ") + "</p>";
        btn.addEventListener("click", function () {
          var openNow = panel.hidden;
          host.querySelectorAll(".nk-theme-panel").forEach(function (p) { p.hidden = true; });
          host.querySelectorAll(".nk-theme-btn").forEach(function (b) {
            b.setAttribute("aria-expanded", "false"); });
          panel.hidden = !openNow;
          btn.setAttribute("aria-expanded", String(openNow));
        });
        card.appendChild(btn); card.appendChild(panel); host.appendChild(card);
      });
    }
  };

  /* ---------------- SHARED WIZARD ENGINE ---------------- */
  function wizard(host, steps, onDone) {
    if (!host) return;
    var answers = {}, i = 0;
    var body = el("div", "nk-wiz-body"), result = el("div", "nk-wiz-result");
    result.setAttribute("aria-live", "polite");
    host.appendChild(body); host.appendChild(result);
    function render() {
      body.innerHTML = ""; result.innerHTML = "";
      if (i >= steps.length) { onDone(result, answers); return; }
      var s = steps[i];
      body.appendChild(el("p", "nk-wiz-step",
        "Step " + (i + 1) + " of " + steps.length));
      body.appendChild(el("h3", "nk-wiz-q", s.q));
      s.options.forEach(function (o) {
        var b = el("button", "nk-option", o.label); b.type = "button";
        b.addEventListener("click", function () { answers[s.id] = o; i++; render(); });
        body.appendChild(b);
      });
      if (i > 0) {
        var back = el("button", "nk-back", "← Back"); back.type = "button";
        back.addEventListener("click", function () { i--; render(); });
        body.appendChild(back);
      }
    }
    render();
    return { restart: function () { answers = {}; i = 0; render(); } };
  }
  function resultCard(host, title, lines, scriptLine) {
    host.innerHTML = "";
    host.appendChild(el("h3", "nk-result-title", title));
    lines.forEach(function (l) { host.appendChild(el("p", null, l)); });
    if (scriptLine) {
      var q = el("blockquote", "nk-script", scriptLine); host.appendChild(q);
    }
    var st = clinicStatus();
    host.appendChild(el("p", "nk-status", st.message + " (" + CLINIC.hoursText + ")"));
    host.appendChild(callBtn());
  }

  /* ---------------- 1. TREATMENT FINDER ---------------- */
  var CONCERNS = {
    pain:      { label: "Tooth pain", discuss: ["Root canal treatment", "Filling", "Extraction (only if the tooth can't be saved)"],
                 ask: "what is causing the pain and can the tooth be saved" },
    sensitivity:{ label: "Sensitivity to hot / cold / sweet", discuss: ["Filling", "Desensitising treatment", "Cleaning & polishing"],
                 ask: "why the tooth is sensitive and how to stop it" },
    broken:    { label: "Broken or chipped tooth", discuss: ["Filling / bonding", "Crown", "Root canal if the nerve is exposed"],
                 ask: "whether the nerve is affected and how to rebuild the tooth" },
    missing:   { label: "Missing tooth / teeth", discuss: ["Dental implant", "Bridge", "Denture"],
                 ask: "which replacement suits my bone, health and budget" },
    crooked:   { label: "Crooked teeth / alignment", discuss: ["Braces", "Clear aligners"],
                 ask: "how long alignment would take in my case" },
    stains:    { label: "Yellow or stained teeth", discuss: ["Cleaning & polishing", "Teeth whitening", "Veneers"],
                 ask: "whether cleaning alone will help or whitening is better" },
    gums:      { label: "Bleeding or swollen gums", discuss: ["Cleaning & polishing", "Deep cleaning (scaling & root planing)", "Gum treatment"],
                 ask: "how healthy my gums are and what cleaning I need" },
    wisdom:    { label: "Wisdom tooth trouble", discuss: ["Wisdom tooth assessment", "Wisdom tooth removal if needed"],
                 ask: "whether my wisdom tooth needs removal or can be watched" },
    child:     { label: "My child's teeth", discuss: ["Kids' check-up", "Fluoride application", "Filling for milk teeth"],
                 ask: "what my child needs now and how to prevent cavities" },
    checkup:   { label: "Just a check-up / cleaning", discuss: ["Dental check-up", "Cleaning & polishing"],
                 ask: "a full check-up and cleaning, and what to watch for" }
  };
  var finder = {
    init: function (target) {
      var host = typeof target === "string" ? document.querySelector(target) : target;
      if (!host) return;
      wizard(host, [
        { id: "concern", q: "What best describes your concern?",
          options: Object.keys(CONCERNS).map(function (k) {
            return { value: k, label: CONCERNS[k].label }; }) },
        { id: "duration", q: "How long has this been going on?",
          options: [
            { value: "today", label: "Started today / suddenly", urgent: true },
            { value: "days", label: "A few days", urgent: true },
            { value: "weeks", label: "Weeks", urgent: false },
            { value: "months", label: "Months or longer", urgent: false },
            { value: "none", label: "No problem — just planning ahead", urgent: false }] },
        { id: "priority", q: "What matters most to you?",
          options: [
            { value: "pain", label: "Stop the pain / discomfort" },
            { value: "looks", label: "How my smile looks" },
            { value: "cost", label: "Keeping cost manageable" },
            { value: "visits", label: "Fewest visits possible" },
            { value: "lasting", label: "A long-lasting fix" }] }
      ], function (out, a) {
        var c = CONCERNS[a.concern.value];
        var lines = [
          "Patients with “" + c.label.toLowerCase() + "” often discuss: " +
            c.discuss.join(", ") + ". Which one fits you can only be decided after an " +
            "in-person examination (and an X-ray if needed) — this tool doesn't diagnose. Availability of each option is confirmed on call."
        ];
        if (a.duration.urgent && a.concern.value !== "checkup")
          lines.push("Because this is recent or sudden, don't wait it out — call in the next clinic session, sooner if pain is severe or there's swelling.");
        if (a.priority.value === "cost")
          lines.push("On cost: ask for the estimate and options before treatment starts. Reviewers repeatedly call pricing here fair and upfront — exact cost still depends on examination.");
        if (a.priority.value === "visits")
          lines.push("On visits: ask how many sittings each option needs and whether any can be combined.");
        if (a.priority.value === "lasting")
          lines.push("On longevity: ask how long each option typically lasts and what maintenance it needs.");
        if (a.priority.value === "looks")
          lines.push("On appearance: ask to see how the result would look and what shade/finish options exist.");
        resultCard(out, "Worth discussing at NK Smile", lines,
          "Say on the call: “Hello, I have " + c.label.toLowerCase() +
          ". I'd like to know " + c.ask + ". When can I come in?”");
      });
    }
  };

  /* ---------------- 2. SMILE ASSESSMENT ---------------- */
  var assessment = {
    init: function (target) {
      var host = typeof target === "string" ? document.querySelector(target) : target;
      if (!host) return;
      var Q = [
        { id: "pain", q: "Any tooth pain in the last month?",
          options: [{ label: "None", score: 0 }, { label: "Mild, comes and goes", score: 1 },
                    { label: "Strong or keeps me awake", score: 3, flag: "Strong pain should be examined promptly — don't just manage it with tablets." }] },
        { id: "gums", q: "Do your gums bleed when you brush?",
          options: [{ label: "Never", score: 0 }, { label: "Sometimes", score: 1, flag: "Occasional bleeding usually means gums need professional cleaning and gentler technique." },
                    { label: "Often", score: 2, flag: "Frequent bleeding is a sign to get gums checked soon." }] },
        { id: "sens", q: "Sensitivity to cold, hot or sweet?",
          options: [{ label: "None", score: 0 }, { label: "Brief twinge", score: 1 },
                    { label: "Lingers after the food/drink is gone", score: 2, flag: "Lingering sensitivity can mean a deeper problem — worth an examination." }] },
        { id: "smile", q: "How do you feel about your smile in photos?",
          options: [{ label: "Happy with it", score: 0 }, { label: "I'd change one thing", score: 1 },
                    { label: "I hide my smile", score: 1, flag: "Hiding your smile is reason enough to ask about options — many fixes are simpler than people expect." }] },
        { id: "visit", q: "When was your last dental visit?",
          options: [{ label: "Within 6 months", score: 0 }, { label: "6–12 months ago", score: 1 },
                    { label: "Over a year / can't remember", score: 2, flag: "Over a year since a check-up means small problems may be growing unseen." }] },
        { id: "habit", q: "Any of these apply? (pick the closest)",
          options: [{ label: "None", score: 0 }, { label: "Frequent sweets / fizzy drinks", score: 1 },
                    { label: "Tobacco / smoking", score: 2, flag: "Tobacco raises gum and oral-cancer risk — regular screening matters." },
                    { label: "I grind my teeth / wake with jaw ache", score: 1, flag: "Grinding wears teeth down; ask about a night guard." }] }
      ];
      wizard(host, Q, function (out, a) {
        var total = 0, flags = [];
        Q.forEach(function (q) {
          var o = a[q.id]; total += o.score;
          if (o.flag) flags.push(o.flag);
        });
        var band = total <= 1 ? "Looking good — keep the routine" :
                   total <= 5 ? "Worth a check-up soon" : "Book a visit this week";
        var lines = ["This is a self-check to help you decide, not a diagnosis or a health score."];
        if (total <= 1) lines.push("Nothing you reported needs urgent attention. A check-up and cleaning every 6 months keeps it that way.");
        else if (total <= 5) lines.push("A few things you reported deserve a proper look before they become bigger (and costlier) problems.");
        else lines.push("Several answers point the same way: get examined this week rather than waiting.");
        flags.forEach(function (f) { lines.push("• " + f); });
        resultCard(out, band, lines,
          "Say on the call: “Hello, I'd like a check-up. A few things have been bothering me and I want them looked at.”");
      });
    }
  };

  /* ---------------- 3. SYMPTOM GUIDE ---------------- */
  var SYMPTOMS = {
    throbbing: { label: "Throbbing tooth pain", urgent: true,
      causes: "Common causes include deep decay reaching the nerve, infection, or a cracked tooth.",
      home: "A cold compress outside the cheek and pain relief you've safely used before may help short-term. Don't place aspirin directly on the gum, and don't apply heat to a swollen face.",
      clinic: "Examination and usually an X-ray to find the source, then options explained before treatment." },
    swelling: { label: "Swelling of gum, cheek or jaw", urgent: true,
      causes: "Often a dental infection or an erupting/problem wisdom tooth.",
      home: "Cold compress outside the cheek. Swelling with fever, difficulty opening the mouth, swallowing or breathing is an emergency — go to the nearest hospital emergency department, don't wait for clinic hours.",
      clinic: "Find and treat the source of infection; antibiotics alone don't fix the tooth causing it." },
    bleeding: { label: "Bleeding gums", urgent: false,
      causes: "Most often gum inflammation from plaque/tartar build-up; occasionally other health factors.",
      home: "Keep brushing gently with a soft brush — stopping makes it worse. Floss or use interdental brushes daily.",
      clinic: "Cleaning to remove tartar, gum-health check, and home-care guidance." },
    sensitive: { label: "Sensitivity to cold / sweet", urgent: false,
      causes: "Worn enamel, gum recession, decay, a leaking filling, or recent whitening.",
      home: "A sensitivity toothpaste used consistently for 2+ weeks helps many people. Avoid very acidic drinks.",
      clinic: "Pinpoint which tooth and why, then treat the cause — not just the symptom." },
    broken: { label: "Broken / chipped tooth", urgent: true,
      causes: "Biting something hard, decay weakening the tooth, grinding, or injury.",
      home: "Rinse with lukewarm water, keep any fragment, avoid chewing on that side. Sharp pain or a visible pink/red spot means the nerve may be exposed — call promptly.",
      clinic: "Assess nerve involvement, then rebuild with filling/bonding or a crown as suitable." },
    knocked: { label: "Tooth knocked out / injury", urgent: true,
      causes: "Accident or sports injury. Time matters enormously.",
      home: "Hold the tooth by the crown (not the root), rinse briefly if dirty — don't scrub. If you can, place it back in the socket; otherwise keep it in milk or saliva and reach a dentist/hospital immediately, ideally within 30–60 minutes.",
      clinic: "Re-implantation/stabilisation where possible and follow-up planning. Outside clinic hours, go to hospital emergency." },
    badbreath: { label: "Persistent bad breath", urgent: false,
      causes: "Usually gum disease, tartar, decay, dry mouth, or tongue coating; sometimes sinus/stomach causes.",
      home: "Brush twice daily including the tongue, clean between teeth, stay hydrated.",
      clinic: "Check gums and teeth for the source and clean professionally." },
    ulcer: { label: "Mouth ulcer / sore that won't heal", urgent: false,
      causes: "Most ulcers heal in 7–10 days (biting, stress, spicy food). One lasting beyond 2 weeks needs examination.",
      home: "Avoid spicy/acidic food; lukewarm salt-water rinses can soothe.",
      clinic: "Examine any sore lasting over 2 weeks — early checking is exactly what screening is for." }
  };
  var symptoms = {
    init: function (target) {
      var host = typeof target === "string" ? document.querySelector(target) : target;
      if (!host) return;
      var list = el("div", "nk-symptom-list"), out = el("div", "nk-symptom-out");
      out.setAttribute("aria-live", "polite");
      Object.keys(SYMPTOMS).forEach(function (k) {
        var s = SYMPTOMS[k];
        var b = el("button", "nk-option", s.label + (s.urgent ? "  •  don't delay" : ""));
        b.type = "button";
        b.addEventListener("click", function () {
          list.querySelectorAll(".nk-option").forEach(function (x) {
            x.setAttribute("aria-pressed", "false"); });
          b.setAttribute("aria-pressed", "true");
          resultCard(out, s.label, [
            "Possible causes (general information, not a diagnosis): " + s.causes,
            "At home: " + s.home,
            "At the clinic: " + s.clinic
          ], "Say on the call: “Hello, I have " + s.label.toLowerCase() +
             ". How soon can I be seen?”");
        });
        list.appendChild(b);
      });
      host.appendChild(list); host.appendChild(out);
    }
  };

  /* ---------------- 4. APPOINTMENT PLANNER (honest) ---------------- */
  var planner = {
    status: clinicStatus,
    init: function (target) {
      var host = typeof target === "string" ? document.querySelector(target) : target;
      if (!host) return;
      host.innerHTML =
        '<p class="nk-planner-note"><strong>Plan your call — this does not book an ' +
        'appointment.</strong> Nothing is submitted or reserved. You\'ll get a ready-to-read ' +
        'script, then you call ' + CLINIC.phoneDisplay + ' and the clinic confirms.</p>' +
        '<p class="nk-status" aria-live="polite"></p>' +
        '<label>Your name (optional, stays in your browser) ' +
        '<input class="nk-p-name" type="text" autocomplete="name"></label>' +
        '<label>Reason for visit <select class="nk-p-reason">' +
        Object.keys(CONCERNS).map(function (k) {
          return '<option value="' + k + '">' + esc(CONCERNS[k].label) + "</option>"; }).join("") +
        '</select></label>' +
        '<label>Preferred day <select class="nk-p-day"></select></label>' +
        '<fieldset class="nk-p-session"><legend>Preferred session</legend>' +
        '<label><input type="radio" name="nk-session" value="morning" checked> ' +
        'Morning 10:00 AM–1:00 PM</label>' +
        '<label><input type="radio" name="nk-session" value="evening"> ' +
        'Evening 5:30–10:00 PM</label>' +
        '<p class="nk-p-session-note" aria-live="polite"></p></fieldset>' +
        '<button type="button" class="nk-btn nk-p-make">Make my call script</button>' +
        '<div class="nk-p-out" aria-live="polite"></div>';
      var daySel = host.querySelector(".nk-p-day"),
          note = host.querySelector(".nk-p-session-note"),
          evening = host.querySelector('input[value="evening"]'),
          morning = host.querySelector('input[value="morning"]');
      var DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      for (var i = 0; i < 7; i++) {
        var d = new Date(); d.setDate(d.getDate() + i);
        var o = el("option", null,
          (i === 0 ? "Today" : i === 1 ? "Tomorrow" : DAY[d.getDay()]) +
          ", " + d.getDate() + " " + MON[d.getMonth()] +
          (d.getDay() === 0 ? " (Sunday — morning only)" : ""));
        o.value = i; o.setAttribute("data-dow", d.getDay());
        daySel.appendChild(o);
      }
      function syncSession() {
        var dow = Number(daySel.options[daySel.selectedIndex].getAttribute("data-dow"));
        var isSun = dow === 0;
        evening.disabled = isSun;
        if (isSun && evening.checked) morning.checked = true;
        note.textContent = isSun
          ? "Closed Sunday evenings — Sunday hours are 10:00 AM–1:00 PM only."
          : "Note the afternoon break: closed 1:00–5:30 PM.";
      }
      daySel.addEventListener("change", syncSession); syncSession();
      host.querySelector(".nk-status").textContent =
        clinicStatus().message + " (" + CLINIC.hoursText + ")";
      host.querySelector(".nk-p-make").addEventListener("click", function () {
        var name = host.querySelector(".nk-p-name").value.trim();
        var reason = CONCERNS[host.querySelector(".nk-p-reason").value].label.toLowerCase();
        var dayText = daySel.options[daySel.selectedIndex].textContent
          .replace(" (Sunday — morning only)", "");
        var session = evening.checked ? "evening (5:30–10:00 PM)" : "morning (10:00 AM–1:00 PM)";
        var script = "Hello, " + (name ? "I'm " + name + ". " : "") +
          "I'd like an appointment for " + reason + ". Is " + dayText.toLowerCase() +
          " " + session + " available? Roughly how long will it take, what will it " +
          "cost approximately, and should I bring anything (past X-rays or reports)?";
        var out = host.querySelector(".nk-p-out"); out.innerHTML = "";
        out.appendChild(el("h3", "nk-result-title", "Your call script"));
        out.appendChild(el("blockquote", "nk-script", script));
        out.appendChild(el("p", "nk-status", clinicStatus().message));
        out.appendChild(callBtn("Call now: " + CLINIC.phoneDisplay));
        var copy = el("button", "nk-btn nk-btn-copy", "Copy script"); copy.type = "button";
        copy.addEventListener("click", function () {
          if (navigator.clipboard) navigator.clipboard.writeText(script).then(function () {
            copy.textContent = "Copied ✓"; });
        });
        out.appendChild(copy);
        out.appendChild(el("p", "nk-planner-note",
          "Reminder: your appointment exists only once the clinic confirms it on the call."));
      });
    }
  };

  /* ---------------- 5. COST GUIDANCE (no invented prices) ---------------- */
  var cost = {
    topics: [
      { q: "What will my treatment cost?",
        a: "An honest number needs an examination first — the same symptom can need a small filling or a root canal plus crown. What you can expect here, per reviewers: options and estimate explained before treatment begins, so you decide with the number in front of you." },
      { q: "What makes one option cost more than another?",
        a: "Materials (for example crown type), laboratory work, number of visits, X-rays, and how much tooth structure remains. Ask what each option gives you in strength, appearance and lifespan — cheapest and best-value aren't always the same." },
      { q: "Are prices really affordable?",
        a: "“Affordable / fair pricing” is one of the most repeated themes across NK Smile's 308 reviews (5.0★). That's patients' verdict, not a price list — your exact estimate comes after examination, before you commit." },
      { q: "Can I pay in parts?",
        a: "Ask on the call — payment arrangements depend on the treatment plan, and we'd rather confirm current options than promise something here that may not apply to your case." },
      { q: "Will the estimate change mid-treatment?",
        a: "Ask this directly before starting: what could change the estimate (for example, decay deeper than the X-ray suggested) and will they pause and re-confirm with you first? A clear answer is a good sign — clear explanations are exactly what reviewers praise here." }
    ],
    init: function (target) {
      var host = typeof target === "string" ? document.querySelector(target) : target;
      if (!host) return;
      cost.topics.forEach(function (t) {
        var wrap = el("div", "nk-cost-item");
        var b = el("button", "nk-theme-btn", t.q); b.type = "button";
        b.setAttribute("aria-expanded", "false");
        var p = el("div", "nk-theme-panel"); p.hidden = true;
        p.appendChild(el("p", null, t.a));
        b.addEventListener("click", function () {
          var openNow = p.hidden;
          host.querySelectorAll(".nk-theme-panel").forEach(function (x) { x.hidden = true; });
          host.querySelectorAll(".nk-theme-btn").forEach(function (x) {
            x.setAttribute("aria-expanded", "false"); });
          p.hidden = !openNow; b.setAttribute("aria-expanded", String(openNow));
        });
        wrap.appendChild(b); wrap.appendChild(p); host.appendChild(wrap);
      });
      var foot = el("p", "nk-status",
        "Exact cost only after examination — call " + CLINIC.phoneDisplay + " for guidance.");
      host.appendChild(foot); host.appendChild(callBtn());
    }
  };

  /* ---------------- 6. SITE SEARCH ---------------- */
  var search = {
    index: [
      { title: "Home — NK Smile Dental Clinic, Chennai", url: "/index.html", kw: "dentist chennai dental clinic near me", sum: "5.0★ from 308 reviews. Mon–Sat 10–1 & 5:30–10, Sun 10–1." },
      { title: "All Treatments", url: "/treatments.html", kw: "services treatment list", sum: "Every treatment explained in plain language." },
      { title: "Root Canal Treatment", url: "/treatments/root-canal.html", kw: "pain nerve infection rct", sum: "Save a painful, infected tooth instead of removing it." },
      { title: "Dental Implants", url: "/treatments/dental-implants.html", kw: "missing tooth replacement", sum: "Fixed replacement for missing teeth." },
      { title: "Crowns & Bridges", url: "/treatments/crowns-and-bridges.html", kw: "cap crown fit broken tooth bridge", sum: "Rebuild and protect weakened teeth." },
      { title: "Braces & Orthodontics", url: "/treatments/orthodontics.html", kw: "crooked teeth straighten orthodontics", sum: "Straighten teeth — assessment decides suitability." },
      { title: "Cleaning & Scaling", url: "/treatments/cleaning-and-scaling.html", kw: "scaling tartar stains bleeding gums hygiene", sum: "Remove tartar and help bleeding gums; fresher breath." },
      { title: "Teeth Whitening", url: "/treatments/teeth-whitening.html", kw: "yellow white bright smile stains", sum: "Brighten stained teeth after a suitability check — confirm availability on call." },
      { title: "Tooth Extraction & Wisdom Teeth", url: "/treatments/tooth-extraction.html", kw: "remove wisdom pain surgery", sum: "Gentle removal when a tooth can't be saved." },
      { title: "Kids Dentistry", url: "/treatments/kids-dentistry.html", kw: "child children milk teeth cavity fluoride", sum: "Friendly dental care for children." },
      { title: "Dentures", url: "/treatments/dentures.html", kw: "false teeth complete partial elderly", sum: "Removable replacements for missing teeth." },
      { title: "Fillings", url: "/treatments/fillings.html", kw: "cavity decay hole composite", sum: "Tooth-coloured repair for cavities and chips." },
      { title: "About the Clinic", url: "/about.html", kw: "doctor team hygienic why us", sum: "Kind care, clear explanations, hygienic clinic." },
      { title: "Gallery", url: "/gallery.html", kw: "photos clinic rooms hygiene smiles", sum: "Illustrative imagery of modern dental care settings." },
      { title: "Patient Reviews — 5.0★ (308)", url: "/reviews.html", kw: "rating stars feedback gentle affordable honest", sum: "Full breakdown shown: 303 five-star, and the rest too." },
      { title: "Smile Tools", url: "/smile-tools.html", kw: "finder assessment symptom planner cost search", sum: "Treatment finder, smile assessment, symptom guide, call planner." },
      { title: "Appointment", url: "/appointment.html", kw: "book appointment call phone hours timing sunday evening", sum: "Call 098408 62273. Mon–Sat 10–1 & 5:30–10, Sun 10–1." },
      { title: "FAQs", url: "/faq.html", kw: "questions cost pain visits sunday", sum: "Straight answers before you call." }
    ],
    query: function (q, limit) {
      q = (q || "").trim().toLowerCase();
      if (!q) return [];
      var terms = q.split(/\s+/);
      return search.index.map(function (item) {
        var score = 0;
        terms.forEach(function (t) {
          if (item.title.toLowerCase().indexOf(t) > -1) score += 5;
          if (item.kw.indexOf(t) > -1) score += 3;
          if (item.sum.toLowerCase().indexOf(t) > -1) score += 1;
        });
        return { item: item, score: score };
      }).filter(function (r) { return r.score > 0; })
        .sort(function (a, b) { return b.score - a.score; })
        .slice(0, limit || 8)
        .map(function (r) { return r.item; });
    },
    init: function (inputSel, resultsSel) {
      var input = document.querySelector(inputSel || "#nk-search");
      var host = document.querySelector(resultsSel || "#nk-search-results");
      if (!input || !host) return;
      var active = -1;
      function render() {
        var hits = search.query(input.value);
        host.innerHTML = ""; active = -1;
        if (!input.value.trim()) return;
        if (!hits.length) {
          host.appendChild(el("p", "nk-search-empty",
            "No matches — try “pain”, “implant” or “cost”, or call " + CLINIC.phoneDisplay + "."));
          return;
        }
        var ul = el("ul", "nk-search-list");
        hits.forEach(function (h) {
          var li = el("li", "nk-search-item");
          li.innerHTML = '<a href="' + h.url + '"><strong>' + esc(h.title) +
            "</strong><span>" + esc(h.sum) + "</span></a>";
          ul.appendChild(li);
        });
        host.appendChild(ul);
      }
      input.addEventListener("input", render);
      input.addEventListener("keydown", function (e) {
        var items = host.querySelectorAll(".nk-search-item a");
        if (!items.length) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          active = e.key === "ArrowDown"
            ? Math.min(active + 1, items.length - 1) : Math.max(active - 1, 0);
          items[active].focus();
        } else if (e.key === "Escape") { input.value = ""; render(); input.focus(); }
      });
    }
  };

  /* ---------------- INIT ALL ---------------- */
  function initAll() {
    gallery.init();
    reviews.renderBreakdown("#nk-breakdown");
    reviews.renderThemes("#nk-themes");
    assessment.init("#nk-assessment");
    search.init();
    /* Lane31 upgrades (appended below) own these hosts; legacy
       finder/symptoms/planner/cost stay as API-only fallback. */
    if (global.NKTools31) {
      global.NKTools31.init({
        symptoms: document.querySelector("#nk31-symptoms") ? "#nk31-symptoms" : "#nk-symptoms",
        finder:   document.querySelector("#nk31-finder")   ? "#nk31-finder"   : "#nk-finder",
        cost:     document.querySelector("#nk31-cost")     ? "#nk31-cost"     : "#nk-cost",
        prep:     document.querySelector("#nk31-prep")     ? "#nk31-prep"     : "#nk-planner"
      });
    } else {
      finder.init("#nk-finder"); symptoms.init("#nk-symptoms");
      planner.init("#nk-planner"); cost.init("#nk-cost");
    }
  }

  global.NKTools = {
    clinic: CLINIC, clinicStatus: clinicStatus, gallery: gallery,
    reviews: reviews, finder: finder, assessment: assessment,
    symptoms: symptoms, planner: planner, cost: cost,
    search: search, initAll: initAll
  };
  if (typeof module !== "undefined" && module.exports) module.exports = global.NKTools;
})(typeof window !== "undefined" ? window : globalThis);

/* Lane31 smile-tools upgrades integrated copy */
/* ============================================================
   NK SMILE — LANE 31/50 · SMILE TOOLS INTERACTIVE UPGRADE
   Drop-in enhancement layer. Vanilla JS, zero dependencies.
   Does NOT replace assets/tools.js — parent chooses mounts.

   HARD RULES BAKED IN
   · Symptom checker is NON-DIAGNOSTIC guidance + urgency only.
   · NO clinic prices anywhere. Cost module outputs a RELATIVE
     complexity band + cost drivers. Exact estimate only after
     examination. There is deliberately no currency figure,
     range or payment claim in this file.
   · Nothing is submitted, stored or transmitted. No booking.
     Appointment prep only builds a call script + checklist
     in the visitor's browser.
   · Real page URLs only (treatments/*.html as on disk).

   USAGE (parent integration)
     <script src="lanes50/lane31-tools.js" defer></script>
     NKTools31.initAll();                 // new hosts below
     // or mount over existing hosts:
     NKTools31.init({ symptoms:"#nk-symptoms", finder:"#nk-finder",
                      cost:"#nk-cost", prep:"#nk-planner" });
   Default hosts: #nk31-symptoms #nk31-finder #nk31-cost #nk31-prep
   Pure logic is exported for tests: triage / rankFinder /
   costBand / buildPrep / clinicStatusIST (also module.exports).
   ============================================================ */
(function (global) {
  "use strict";

  var CLINIC = {
    phoneDisplay: "098408 62273",
    phoneHref: "tel:+919840862273",
    /* Evening close 10:00 PM (Google Maps, 24 Dec 2026) — confirmed. */
    hours: { 0: [[600, 780]], 1: [[600, 780], [1050, 1320]],
             2: [[600, 780], [1050, 1320]], 3: [[600, 780], [1050, 1320]],
             4: [[600, 780], [1050, 1320]], 5: [[600, 780], [1050, 1320]],
             6: [[600, 780], [1050, 1320]] },
    hoursText: "Mon–Sat 10:00 AM–1:00 PM & 5:30–10:00 PM · Sun 10:00 AM–1:00 PM"
  };
  var DISCLAIMER =
    "Guidance only — this is not a diagnosis and cannot tell you what " +
    "treatment you need. Only an in-person examination (and an X-ray if " +
    "needed) can do that.";

  /* Real files on disk — audited 24 Dec 2026. */
  var T = {
    checkup:   ["Dental check-up", "treatments/dental-checkup.html"],
    cleaning:  ["Cleaning & scaling", "treatments/cleaning-and-scaling.html"],
    filling:   ["Fillings", "treatments/fillings.html"],
    rootcanal: ["Root canal", "treatments/root-canal.html"],
    crown:     ["Crowns", "treatments/crowns.html"],
    bridge:    ["Crowns & bridges", "treatments/crowns-and-bridges.html"],
    implant:   ["Dental implants", "treatments/dental-implants.html"],
    denture:   ["Dentures", "treatments/dentures.html"],
    braces:    ["Braces & orthodontics", "treatments/orthodontics.html"],
    aligners:  ["Clear aligners", "treatments/aligners.html"],
    whitening: ["Teeth whitening", "treatments/teeth-whitening.html"],
    gum:       ["Gum care", "treatments/gum-care.html"],
    kids:      ["Kids dentistry", "treatments/kids-dentistry.html"],
    extract:   ["Tooth extraction", "treatments/tooth-extraction.html"]
  };

  function fmtTime(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    var ap = h >= 12 ? "PM" : "AM", h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + (m ? ":" + String(m).padStart(2, "0") : "") + " " + ap;
  }

  /* Clinic status in IST regardless of visitor timezone.
     Fixes tools.js clinicStatus(), which used visitor-local time. */
  function clinicStatusIST(now) {
    now = now || new Date();
    var parts = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata",
      weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false })
      .formatToParts(now).forEach(function (p) { parts[p.type] = p.value; });
    var day = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(parts.weekday);
    var mins = (Number(parts.hour) % 24) * 60 + Number(parts.minute);
    var sessions = CLINIC.hours[day], i, s;
    for (i = 0; i < sessions.length; i++) {
      s = sessions[i];
      if (mins >= s[0] && mins < s[1])
        return { open: true, message: "Open now — closes " + fmtTime(s[1]) + " (Chennai time)." };
      if (mins < s[0])
        return { open: false, message: "Closed right now (Chennai time). We reopen today at " + fmtTime(s[0]) + "." };
    }
    var next = CLINIC.hours[(day + 1) % 7][0][0];
    return { open: false, message: "Closed right now (Chennai time). We reopen tomorrow at " + fmtTime(next) + "." };
  }

  /* ================= 1. SYMPTOM CHECKER (non-diagnostic) ================= */
  var SYMPTOMS = {
    throbbing:  { label: "Throbbing / severe tooth pain", w: 3,
      info: "Common causes include deep decay reaching the nerve, infection, or a cracked tooth.",
      home: "Cold compress outside the cheek; pain relief you have safely used before may help short-term. Never place aspirin on the gum or heat on a swollen face.",
      links: ["rootcanal", "filling"] },
    swelling:   { label: "Swelling of gum, cheek or jaw", w: 3,
      info: "Often a dental infection or a problem wisdom tooth.",
      home: "Cold compress outside the cheek. Do not wait it out — swelling can spread.",
      links: ["checkup", "extract"] },
    broken:     { label: "Broken / chipped tooth", w: 2,
      info: "Biting something hard, decay weakening the tooth, grinding, or injury.",
      home: "Rinse with lukewarm water, keep any fragment, avoid chewing on that side.",
      links: ["filling", "crown"] },
    sensitive:  { label: "Sensitivity to cold / hot / sweet", w: 1,
      info: "Worn enamel, gum recession, decay, a leaking filling, or recent whitening.",
      home: "Sensitivity toothpaste used consistently for 2+ weeks helps many people; avoid very acidic drinks.",
      links: ["filling", "cleaning"] },
    bleeding:   { label: "Bleeding or swollen gums", w: 1,
      info: "Most often gum inflammation from plaque/tartar build-up; occasionally other health factors.",
      home: "Keep brushing gently with a soft brush — stopping makes it worse. Clean between teeth daily.",
      links: ["cleaning", "gum"] },
    badbreath:  { label: "Persistent bad breath", w: 1,
      info: "Usually gum disease, tartar, decay, dry mouth or tongue coating; sometimes sinus/stomach causes.",
      home: "Brush twice daily including the tongue, clean between teeth, stay hydrated.",
      links: ["cleaning", "gum"] },
    ulcer:      { label: "Mouth ulcer / sore", w: 1,
      info: "Most ulcers heal in 7–10 days. One lasting beyond 2 weeks needs examination.",
      home: "Avoid spicy/acidic food; lukewarm salt-water rinses can soothe.",
      links: ["checkup"] },
    loose:      { label: "Loose tooth (adult)", w: 2,
      info: "Can follow gum disease, injury, or heavy bite forces. Adult teeth should not move noticeably.",
      home: "Avoid biting on it; do not wiggle it to test it.",
      links: ["gum", "checkup"] },
    jaw:        { label: "Jaw ache / clicking / grinding", w: 1,
      info: "Grinding, clenching, bite imbalance or jaw-joint strain are common contributors.",
      home: "Soft foods for a few days, warm compress, notice daytime clenching.",
      links: ["checkup"] },
    missing:    { label: "Missing tooth / teeth", w: 0,
      info: "Gaps can let neighbouring teeth drift and make chewing harder over time.",
      home: "No home fix — plan a discussion about replacement options and timing.",
      links: ["implant", "bridge", "denture"] }
  };
  var RED_FLAGS = {
    breathing: "Trouble breathing or swallowing",
    eye:       "Swelling spreading towards the eye / vision change",
    fever:     "Fever with dental pain or swelling",
    knocked:   "Tooth knocked out (in the last hour)",
    bleeding:  "Bleeding that will not stop after 15 minutes of pressure",
    mouth:     "Cannot open the mouth properly",
    trauma:    "Injury to face/jaw, or a tooth pushed out of place"
  };

  /* input: {symptoms:[keys], redFlags:[keys],
             duration:"today|days|weeks|months", severity:0..3}
     output tier: emergency | urgent | soon | routine (+reasons) */
  function triage(input) {
    input = input || {};
    var sym = input.symptoms || [], red = input.redFlags || [];
    var reasons = [], score = 0;
    sym.forEach(function (k) { if (SYMPTOMS[k]) score += SYMPTOMS[k].w; });
    if (input.severity >= 3) { score += 3; reasons.push("You rated the discomfort severe."); }
    else if (input.severity === 2) score += 1;
    if (input.duration === "today" || input.duration === "days") score += 1;

    var emergency = red.some(function (k) {
      return ["breathing", "eye", "knocked", "bleeding", "trauma"].indexOf(k) > -1;
    }) || (red.indexOf("fever") > -1 && sym.indexOf("swelling") > -1)
      || (red.indexOf("mouth") > -1 && sym.indexOf("swelling") > -1);

    if (emergency) return { tier: "emergency", score: score,
      title: "Act now — do not wait for clinic hours",
      action: "Go to the nearest hospital emergency department now, or call " +
        CLINIC.phoneDisplay + " on the way if the clinic is open. A knocked-out " +
        "tooth: hold it by the crown (not the root), rinse briefly if dirty, " +
        "place it back in the socket if you can or keep it in milk — minutes matter.",
      reasons: reasons.concat(red.map(function (k) { return RED_FLAGS[k]; })) };

    if (red.length || score >= 5 || sym.indexOf("swelling") > -1)
      return { tier: "urgent", score: score,
        title: "Call in the next clinic session — do not wait it out",
        action: "Phone " + CLINIC.phoneDisplay + " as soon as the clinic opens " +
          "(" + CLINIC.hoursText + ") and describe exactly what you selected here. " +
          "If it worsens overnight — spreading swelling, fever, trouble swallowing — go to hospital emergency.",
        reasons: reasons };
    if (score >= 2 || (sym.indexOf("ulcer") > -1 &&
        (input.duration === "weeks" || input.duration === "months")))
      return { tier: "soon", score: score,
        title: "Book a visit this week",
        action: "This is unlikely to settle fully on its own, and earlier treatment " +
          "is usually simpler. Call " + CLINIC.phoneDisplay + " and ask for the next suitable session.",
        reasons: reasons };
    return { tier: "routine", score: score,
      title: "Routine — plan a check-up",
      action: "Nothing you selected suggests urgency. A check-up and cleaning " +
        "every 6 months keeps small problems small. Call " + CLINIC.phoneDisplay + " when ready.",
      reasons: reasons };
  }

  /* ================= 2. TREATMENT FINDER QUIZ v2 ================= */
  var CONCERNS = {
    pain:      { label: "Tooth pain", ask: "what is causing the pain and whether the tooth can be saved",
      options: [["rootcanal","lasting"],["filling","visits"],["extract","cost"]] },
    broken:    { label: "Broken or chipped tooth", ask: "whether the nerve is affected and how the tooth can be rebuilt",
      options: [["filling","visits"],["crown","lasting"],["rootcanal","pain"]] },
    missing:   { label: "Missing tooth / teeth", ask: "which replacement suits my bone, health and budget",
      options: [["implant","lasting"],["bridge","visits"],["denture","cost"]] },
    crooked:   { label: "Crooked teeth / alignment", ask: "how long alignment would take in my case, and braces vs aligners",
      options: [["braces","cost"],["aligners","looks"]] },
    stains:    { label: "Yellow or stained teeth", ask: "whether cleaning alone will help or whitening is better",
      options: [["cleaning","cost"],["whitening","looks"]] },
    gums:      { label: "Bleeding or swollen gums", ask: "how healthy my gums are and what cleaning I need",
      options: [["cleaning","visits"],["gum","lasting"]] },
    wisdom:    { label: "Wisdom tooth trouble", ask: "whether my wisdom tooth needs removal or can be watched",
      options: [["checkup","visits"],["extract","pain"]] },
    child:     { label: "My child's teeth", ask: "what my child needs now and how to prevent cavities",
      options: [["kids","visits"],["checkup","cost"]] },
    checkup:   { label: "Just a check-up / cleaning", ask: "a full check-up and cleaning, and what to watch for",
      options: [["checkup","lasting"],["cleaning","looks"]] }
  };
  var PRIORITY_Q = {
    pain:    "How is pain controlled during and after treatment?",
    looks:   "Can I see the expected shade/finish before we commit?",
    cost:    "What is the full estimate, what could change it, and are there options at different price points?",
    visits:  "How many sittings, how long is each, and can any be combined?",
    lasting: "How long does each option typically last, and what maintenance does it need?"
  };
  /* answers: {concern, duration, priority, anxiety:"low|some|high"} */
  function rankFinder(a) {
    var c = CONCERNS[a.concern] || CONCERNS.checkup;
    var ranked = c.options.slice().sort(function (x, y) {
      return (y[1] === a.priority ? 1 : 0) - (x[1] === a.priority ? 1 : 0);
    }).map(function (o) {
      return { key: o[0], title: T[o[0]][0], url: T[o[0]][1],
               matchesPriority: o[1] === a.priority };
    });
    var questions = [PRIORITY_Q[a.priority] || PRIORITY_Q.cost,
      "What happens if I wait — and for how long is waiting safe?"];
    if (a.anxiety === "high" || a.anxiety === "some")
      questions.push("I get anxious at the dentist — can we plan a slower pace and a stop signal?");
    var urgency = (a.duration === "today" || a.duration === "days") &&
      a.concern !== "checkup"
      ? "Because this is recent or sudden, call in the next clinic session rather than waiting."
      : "No urgency signal in your answers — book at a time that suits you.";
    return { concern: c.label, discuss: ranked, questions: questions,
      urgency: urgency,
      script: "Hello, I have " + c.label.toLowerCase() + ". I'd like to know " +
        c.ask + ". When can I come in?" };
  }

  /* ================= 3. COST-GUIDANCE ESTIMATOR =================
     Relative complexity ONLY. No price figure, no range, no payment promise.
     If the clinic later supplies a verified price list, parent
     adds ranges in ONE place with an "indicative, confirmed
     after examination" label — never invent them.            */
  var COST_CATS = {
    cleaning:  { label: "Cleaning & polishing", base: 1,
      drivers: ["Amount of tartar / staining", "Whether deeper gum cleaning is needed"] },
    filling:   { label: "Filling", base: 1,
      drivers: ["Size and depth of decay", "Material chosen", "Number of teeth"] },
    rootcanal: { label: "Root canal (+ crown discussion)", base: 3,
      drivers: ["Which tooth (front vs molar canals)", "Infection / re-treatment", "Crown material afterwards"] },
    crown:     { label: "Crown / bridge", base: 3,
      drivers: ["Material (metal-ceramic vs full ceramic/zirconia-type)", "Laboratory work", "Number of units"] },
    implant:   { label: "Dental implant", base: 5,
      drivers: ["Bone condition / grafting need", "Implant system and crown material", "Number of implants", "Staged visits over months"] },
    denture:   { label: "Denture", base: 2,
      drivers: ["Partial vs complete", "Material and teeth quality", "Fittings/adjustments"] },
    ortho:     { label: "Braces / clear aligners", base: 4,
      drivers: ["Complexity and duration of alignment", "Braces type vs aligner system", "Review visits over months"] },
    whitening: { label: "Teeth whitening", base: 2,
      drivers: ["Stain type and starting shade", "Sessions needed", "Whether cleaning must come first"] },
    extract:   { label: "Extraction / wisdom tooth", base: 2,
      drivers: ["Simple vs surgical removal", "Wisdom tooth position on X-ray", "Sedation needs, if any"] }
  };
  /* input: {category, extent:1|2|3, material:0|1|2, diagnostics:0|1} */
  function costBand(input) {
    var cat = COST_CATS[input.category] || COST_CATS.cleaning;
    var score = cat.base + (Number(input.extent) || 1) - 1 +
      (Number(input.material) || 0) + (Number(input.diagnostics) || 0);
    var band = score <= 2 ? "Lower relative complexity" :
               score <= 4 ? "Moderate relative complexity" :
               score <= 6 ? "Higher relative complexity" :
                            "Highest relative complexity";
    return { category: cat.label, score: score, band: band,
      drivers: cat.drivers,
      headline: "Indicative guidance only — not a price.",
      body: "We deliberately do not publish a figure here: the same symptom can " +
        "need a small filling or a root canal plus crown, and an invented range " +
        "would mislead you. Your exact estimate is given after examination, " +
        "before treatment begins, with options explained — that upfront clarity " +
        "is what reviewers repeatedly praise at NK Smile.",
      questions: [
        "What is my full estimate, and what could change it mid-treatment?",
        "What are my options at different price points, and what do I gain/lose with each?",
        "How many visits, and is payment staged across visits?",
        "What is included — X-rays, temporary work, reviews, adjustments?"],
      script: "Hello, I'm considering " + cat.label.toLowerCase() +
        ". I understand the exact cost needs an examination — can I book one " +
        "and get the estimate and options explained before deciding?" };
  }

  /* ================= 4. APPOINTMENT PREP ================= */
  var PREP_FLAGS = {
    diabetes: "Diabetes", bp: "Blood pressure / heart condition",
    allergy: "Allergies (especially medicines / latex)",
    medicines: "Regular medicines (incl. blood thinners)",
    pregnancy: "Pregnant / possibly pregnant",
    anxiety: "Dental anxiety — please go slow",
    previous: "Previous dental work / X-rays available"
  };
  /* input: {name, reason, dayLabel, dow, session, flags:[], bring:[]} */
  function buildPrep(a) {
    a = a || {};
    var warnings = [];
    if (a.dow === 0 && a.session === "evening")
      warnings.push("Closed Sunday evenings — Sunday hours are 10:00 AM–1:00 PM only. Pick Sunday morning or a weekday evening.");
    var checklist = [
      "Eat a light meal before the visit (unless told otherwise on the call)",
      "Brush gently before coming; note exactly where it hurts / when it started",
      "Carry past X-rays, reports or prescriptions if you have them",
      "List every medicine you take — bring the strips or a photo of them",
      "Tell the clinic about allergies, diabetes, BP/heart issues or pregnancy before treatment",
      "Keep 30–60 minutes free; allow time for examination and explanation",
      "Plan travel to Triplicane High Rd and parking/transport in advance"];
    (a.flags || []).forEach(function (f) {
      if (PREP_FLAGS[f]) checklist.push("Mention on arrival: " + PREP_FLAGS[f] + ".");
    });
    var sessionText = a.session === "evening"
      ? "evening (5:30–10:00 PM)" : "morning (10:00 AM–1:00 PM)";
    var script = "Hello, " + (a.name ? "I'm " + a.name + ". " : "") +
      "I'd like an appointment for " + String(a.reason || "a check-up").toLowerCase() +
      ". Is " + String(a.dayLabel || "this week").toLowerCase() + " " + sessionText +
      " available? Roughly how long will it take, what will it cost approximately " +
      "after examination, and should I bring anything?";
    return { checklist: checklist, warnings: warnings, script: script,
      note: "This does not book an appointment and nothing is sent anywhere. " +
        "Your appointment exists only once the clinic confirms it on the call." };
  }

  /* ================= DOM LAYER ================= */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function callBtn(label) {
    var a = el("a", "btn nk31-call", label || ("Call " + CLINIC.phoneDisplay));
    a.href = CLINIC.phoneHref; return a;
  }
  function copyBtn(text, label) {
    var b = el("button", "btn btn-ghost nk31-copy", label || "Copy");
    b.type = "button";
    b.addEventListener("click", function () {
      function done() { b.textContent = "Copied ✓"; }
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(text).then(done, function () { fallback(); });
      else fallback();
      function fallback() {
        var ta = el("textarea"); ta.value = text;
        ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); }
        catch (e) { b.textContent = "Select & copy the text above"; }
        ta.remove();
      }
    });
    return b;
  }
  function resultShell(host, title, tier) {
    host.innerHTML = "";
    var card = el("div", "nk31-result" + (tier ? " nk31-result--" + tier : ""));
    var h = el("h3", "nk31-result-title", title);
    h.tabIndex = -1; card.appendChild(h); host.appendChild(card);
    h.focus({ preventScroll: false });
    return card;
  }
  function finishCard(card, script) {
    if (script) {
      card.appendChild(el("blockquote", "nk31-script", script));
      card.appendChild(copyBtn(script, "Copy call script"));
    }
    card.appendChild(el("p", "nk31-status",
      clinicStatusIST().message + " (" + CLINIC.hoursText + ")"));
    card.appendChild(callBtn());
    card.appendChild(el("p", "nk31-disclaimer", DISCLAIMER));
  }
  function linkList(card, keys) {
    var p = el("p", "nk31-links");
    keys.forEach(function (k, i) {
      if (i) p.appendChild(document.createTextNode(" · "));
      var a = el("a", null, T[k][0]); a.href = T[k][1]; p.appendChild(a);
    });
    card.appendChild(p);
  }

  /* Generic wizard: progress, back, restart, single/multi select,
     aria-pressed, focus moves to each question. */
  function wizard(host, steps, onDone) {
    var answers = {}, i = 0;
    host.innerHTML = "";
    var bar = el("div", "nk31-progress");
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-valuemin", "1");
    bar.setAttribute("aria-valuemax", String(steps.length));
    var fill = el("span", "nk31-progress-fill"); bar.appendChild(fill);
    var body = el("div", "nk31-wiz-body");
    var out = el("div", "nk31-wiz-out"); out.setAttribute("aria-live", "polite");
    host.appendChild(bar); host.appendChild(body); host.appendChild(out);
    function render() {
      body.innerHTML = ""; out.innerHTML = "";
      bar.setAttribute("aria-valuenow", String(Math.min(i + 1, steps.length)));
      fill.style.width = (Math.min(i + 1, steps.length) / steps.length * 100) + "%";
      if (i >= steps.length) { bar.hidden = true; onDone(out, answers, restart); return; }
      bar.hidden = false;
      var s = steps[i];
      body.appendChild(el("p", "nk31-step", "Step " + (i + 1) + " of " + steps.length));
      var q = el("h3", "nk31-q", s.q); q.tabIndex = -1; body.appendChild(q);
      if (s.hint) body.appendChild(el("p", "nk31-hint", s.hint));
      var selected = {};
      s.options.forEach(function (o) {
        var b = el("button", "nk-option nk31-option", o.label);
        b.type = "button"; b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", function () {
          if (!s.multi) { answers[s.id] = o.value; i++; render(); return; }
          selected[o.value] = !selected[o.value];
          b.setAttribute("aria-pressed", String(!!selected[o.value]));
          b.classList.toggle("is-selected", !!selected[o.value]);
        });
        body.appendChild(b);
      });
      if (s.multi) {
        var next = el("button", "btn nk31-next",
          s.noneLabel ? "Continue" : "Continue");
        next.type = "button";
        next.addEventListener("click", function () {
          answers[s.id] = Object.keys(selected).filter(function (k) { return selected[k]; });
          i++; render();
        });
        body.appendChild(next);
        if (s.noneLabel) body.appendChild(el("p", "nk31-hint", s.noneLabel));
      }
      if (i > 0) {
        var back = el("button", "nk31-back", "← Back"); back.type = "button";
        back.addEventListener("click", function () { i--; render(); });
        body.appendChild(back);
      }
      q.focus({ preventScroll: true });
    }
    function restart() { answers = {}; i = 0; render(); }
    render();
    return { restart: restart };
  }
  function restartBtn(card, restart) {
    var b = el("button", "btn btn-ghost nk31-restart", "Start again");
    b.type = "button"; b.addEventListener("click", restart);
    card.appendChild(b);
  }
  function opts(map) {
    return Object.keys(map).map(function (k) {
      return { value: k, label: map[k].label || map[k] }; });
  }

  var symptomsUI = { init: function (host) {
    if (!host) return;
    host.innerHTML = "";
    host.appendChild(el("p", "nk31-disclaimer nk31-disclaimer--top",
      "⚠ " + DISCLAIMER + " If you have trouble breathing/swallowing, " +
      "uncontrolled bleeding, or a knocked-out tooth, go to hospital emergency now."));
    var mount = el("div"); host.appendChild(mount);
    wizard(mount, [
      { id: "symptoms", multi: true, q: "What are you feeling? (pick all that apply)",
        options: opts(SYMPTOMS), noneLabel: "None of these? Continue anyway — or just call us." },
      { id: "redFlags", multi: true, q: "Any of these right now? (pick all that apply)",
        hint: "These change how fast you should act.",
        options: opts(RED_FLAGS), noneLabel: "None — just continue." },
      { id: "duration", q: "How long has this been going on?",
        options: [{value:"today",label:"Started today / suddenly"},
                  {value:"days",label:"A few days"},
                  {value:"weeks",label:"Weeks"},
                  {value:"months",label:"Months or longer"}] },
      { id: "severity", q: "How bad is the discomfort?",
        options: [{value:0,label:"None — just concerned"},
                  {value:1,label:"Mild"},
                  {value:2,label:"Moderate — distracting"},
                  {value:3,label:"Severe — hard to sleep / work"}] }
    ], function (out, a, restart) {
      var r = triage(a);
      var card = resultShell(out, r.title, r.tier);
      card.appendChild(el("p", null, r.action));
      (a.symptoms || []).forEach(function (k) {
        var s = SYMPTOMS[k]; if (!s) return;
        card.appendChild(el("p", null, s.label + " — general information: " + s.info));
        card.appendChild(el("p", null, "At home: " + s.home));
        linkList(card, s.links);
      });
      finishCard(card, "Hello, I used the symptom guide on your website. " +
        "I have " + ((a.symptoms || []).map(function (k) {
          return SYMPTOMS[k].label.toLowerCase(); }).join(", ") || "a dental concern") +
        ". How soon can I be seen?");
      restartBtn(card, restart);
    });
  } };

  var finderUI = { init: function (host) {
    if (!host) return;
    host.innerHTML = "";
    host.appendChild(el("p", "nk31-disclaimer nk31-disclaimer--top",
      "A 30-second quiz to prepare your conversation — it does not recommend " +
      "or diagnose treatment. " + DISCLAIMER));
    var mount = el("div"); host.appendChild(mount);
    wizard(mount, [
      { id: "concern", q: "What best describes your concern?", options: opts(CONCERNS) },
      { id: "duration", q: "How long has this been going on?",
        options: [{value:"today",label:"Started today / suddenly"},
                  {value:"days",label:"A few days"},
                  {value:"weeks",label:"Weeks"},
                  {value:"months",label:"Months or longer"},
                  {value:"none",label:"No problem — planning ahead"}] },
      { id: "priority", q: "What matters most to you?",
        options: [{value:"pain",label:"Stop the pain / discomfort"},
                  {value:"looks",label:"How my smile looks"},
                  {value:"cost",label:"Keeping cost manageable"},
                  {value:"visits",label:"Fewest visits possible"},
                  {value:"lasting",label:"A long-lasting fix"}] },
      { id: "anxiety", q: "How do you feel about dental visits?",
        options: [{value:"low",label:"Fine"},
                  {value:"some",label:"A bit nervous"},
                  {value:"high",label:"Very anxious — I avoid dentists"}] }
    ], function (out, a, restart) {
      var r = rankFinder(a);
      var card = resultShell(out, "Worth discussing at NK Smile");
      card.appendChild(el("p", null, r.urgency));
      card.appendChild(el("p", null,
        "Patients with “" + r.concern.toLowerCase() + "” often discuss the " +
        "options below. Which fits you is decided only after examination."));
      var ul = el("ul", "nk31-discuss");
      r.discuss.forEach(function (d) {
        var li = el("li");
        var link = el("a", null, d.title); link.href = d.url; li.appendChild(link);
        if (d.matchesPriority)
          li.appendChild(el("span", "nk31-tag", " matches your priority"));
        ul.appendChild(li);
      });
      card.appendChild(ul);
      card.appendChild(el("h4", null, "Ask these on the call / at the visit"));
      var ql = el("ul");
      r.questions.forEach(function (q) { ql.appendChild(el("li", null, q)); });
      card.appendChild(ql);
      finishCard(card, "Say on the call: “" + r.script + "”");
      restartBtn(card, restart);
    });
  } };

  var costUI = { init: function (host) {
    if (!host) return;
    host.innerHTML = "";
    host.appendChild(el("p", "nk31-disclaimer nk31-disclaimer--top",
      "Indicative guidance only — this estimator shows relative complexity " +
      "and what drives cost. It is not a price, quote or range. Exact " +
      "estimate only after examination."));
    var mount = el("div"); host.appendChild(mount);
    wizard(mount, [
      { id: "category", q: "What treatment are you considering?", options: opts(COST_CATS) },
      { id: "extent", q: "How much work might be involved?",
        hint: "Your best guess — examination decides.",
        options: [{value:1,label:"One tooth / small area"},
                  {value:2,label:"A few teeth / moderate"},
                  {value:3,label:"Many teeth / full mouth"}] },
      { id: "material", q: "Material / finish preference?",
        options: [{value:0,label:"Simplest sensible option"},
                  {value:1,label:"Balanced strength + looks"},
                  {value:2,label:"Premium, most natural-looking"}] },
      { id: "diagnostics", q: "Might you need X-rays or extra tests?",
        options: [{value:0,label:"Probably not / not sure"},
                  {value:1,label:"Probably yes (pain, implant, wisdom tooth…)"}] }
    ], function (out, a, restart) {
      var r = costBand(a);
      var card = resultShell(out, r.category + " — " + r.band);
      /* visual band meter: 4 segments, filled by score — no currency */
      var meter = el("div", "nk31-meter");
      meter.setAttribute("aria-label", r.band);
      for (var i = 0; i < 4; i++) {
        var seg = el("span", "nk31-meter-seg" +
          (i < Math.min(4, Math.ceil(r.score / 2)) ? " is-on" : ""));
        meter.appendChild(seg);
      }
      card.appendChild(meter);
      card.appendChild(el("p", null, r.headline + " " + r.body));
      card.appendChild(el("h4", null, "What drives the cost here"));
      var ul = el("ul");
      r.drivers.forEach(function (d) { ul.appendChild(el("li", null, d)); });
      card.appendChild(ul);
      card.appendChild(el("h4", null, "Ask before you commit"));
      var ql = el("ul");
      r.questions.forEach(function (q) { ql.appendChild(el("li", null, q)); });
      card.appendChild(ql);
      finishCard(card, "Say on the call: “" + r.script + "”");
      restartBtn(card, restart);
    });
  } };

  var prepUI = { init: function (host) {
    if (!host) return;
    host.innerHTML = "";
    host.appendChild(el("p", "nk31-disclaimer nk31-disclaimer--top",
      "Plan your call — this does not book an appointment. Nothing is " +
      "submitted or stored; everything stays in your browser."));
    var form = el("div", "nk31-prep");
    function field(labelText, control) {
      var lab = el("label", "nk31-field", labelText);
      lab.appendChild(control); form.appendChild(lab); return control;
    }
    var name = field("Your name (optional)", el("input"));
    name.type = "text"; name.autocomplete = "name";
    var reason = field("Reason for visit", el("select"));
    Object.keys(CONCERNS).forEach(function (k) {
      var o = el("option", null, CONCERNS[k].label); o.value = CONCERNS[k].label;
      reason.appendChild(o);
    });
    var day = field("Preferred day", el("select"));
    var DAY = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    var MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    for (var i = 0; i < 7; i++) {
      var d = new Date(); d.setDate(d.getDate() + i);
      var label = (i === 0 ? "Today" : i === 1 ? "Tomorrow" : DAY[d.getDay()]) +
        ", " + d.getDate() + " " + MON[d.getMonth()] +
        (d.getDay() === 0 ? " (Sunday — morning only)" : "");
      var o2 = el("option", null, label);
      o2.value = label.replace(" (Sunday — morning only)", "");
      o2.setAttribute("data-dow", d.getDay()); day.appendChild(o2);
    }
    var session = field("Preferred session", el("select"));
    [["morning", "Morning 10:00 AM–1:00 PM"],
     ["evening", "Evening 5:30–10:00 PM (not Sunday)"]].forEach(function (p) {
      var o = el("option", null, p[1]); o.value = p[0]; session.appendChild(o);
    });
    var flagsBox = el("fieldset", "nk31-flags");
    flagsBox.appendChild(el("legend", null,
      "Anything the clinic should know? (stays in your browser)"));
    var flagInputs = {};
    Object.keys(PREP_FLAGS).forEach(function (k) {
      var lab = el("label", "nk31-check");
      var cb = el("input"); cb.type = "checkbox"; cb.value = k;
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(" " + PREP_FLAGS[k]));
      flagsBox.appendChild(lab); flagInputs[k] = cb;
    });
    form.appendChild(flagsBox);
    var make = el("button", "btn nk31-next", "Make my prep card + call script");
    make.type = "button"; form.appendChild(make);
    var out = el("div", "nk31-wiz-out"); out.setAttribute("aria-live", "polite");
    host.appendChild(form); host.appendChild(out);
    make.addEventListener("click", function () {
      var flags = Object.keys(flagInputs).filter(function (k) {
        return flagInputs[k].checked; });
      var r = buildPrep({ name: name.value.trim(), reason: reason.value,
        dayLabel: day.value, session: session.value,
        dow: Number(day.options[day.selectedIndex].getAttribute("data-dow")),
        flags: flags });
      var card = resultShell(out, "Your appointment prep card");
      r.warnings.forEach(function (w) {
        card.appendChild(el("p", "nk31-warn", "⚠ " + w)); });
      var ul = el("ul", "nk31-checklist");
      r.checklist.forEach(function (c) {
        var li = el("li");
        var cb = el("input"); cb.type = "checkbox";
        li.appendChild(cb);
        li.appendChild(document.createTextNode(" " + c));
        ul.appendChild(li);
      });
      card.appendChild(ul);
      card.appendChild(el("p", "nk31-note", r.note));
      finishCard(card, r.script);
      var print = el("button", "btn btn-ghost", "Print prep card");
      print.type = "button";
      print.addEventListener("click", function () { window.print(); });
      card.appendChild(print);
    });
  } };

  function resolve(sel, fallback) {
    if (!sel) return document.querySelector(fallback);
    return typeof sel === "string" ? document.querySelector(sel) : sel;
  }
  function init(map) {
    map = map || {};
    if (typeof document === "undefined") return;
    symptomsUI.init(resolve(map.symptoms, "#nk31-symptoms"));
    finderUI.init(resolve(map.finder, "#nk31-finder"));
    costUI.init(resolve(map.cost, "#nk31-cost"));
    prepUI.init(resolve(map.prep, "#nk31-prep"));
  }

  global.NKTools31 = {
    clinic: CLINIC, disclaimer: DISCLAIMER, clinicStatusIST: clinicStatusIST,
    triage: triage, rankFinder: rankFinder, costBand: costBand,
    buildPrep: buildPrep, symptoms: symptomsUI, finder: finderUI,
    cost: costUI, prep: prepUI, init: init, initAll: init
  };
  if (typeof module !== "undefined" && module.exports) {
    /* merged export: NKTools (above) stays primary, Lane31 attached */
    if (module.exports && module.exports.NKTools !== global.NKTools31)
      module.exports.NKTools31 = global.NKTools31;
    else module.exports = global.NKTools31;
  }
})(typeof window !== "undefined" ? window : globalThis);
