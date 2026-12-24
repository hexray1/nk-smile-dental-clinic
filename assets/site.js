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

/* NK SMILE · LANE 03 — Preloader / Transitions / Nav
   Public API: window.NKNav = { transitionTo(url), openSearch(), openDrawer(), closeAll() } */
(() => {
  'use strict';
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* ─────────────── 1 · PRELOADER (Lane07 fast cap owns it: floor 320ms,
     ceiling 900ms, session-skip — integrated at end of lane05-micro.js).
     This lane only reveals the dock when Lane07 signals ready, with a
     failsafe so content is never trapped behind the curtain. ─────────────── */
  const pre = $('#nkPreloader');
  const seen = document.documentElement.classList.contains('nk-seen');
  if (!pre || seen || reduced) {
    pre?.remove();
    requestAnimationFrame(revealDock);
  } else {
    document.addEventListener('nk7:ready', () => revealDock(), { once: true });
    setTimeout(() => {                       // failsafe: never trap content
      if (document.contains(pre)) { pre.remove(); revealDock(); }
    }, 1600);
  }

  /* ─────────────── 2 · PAGE-TRANSITION WIPE ─────────────── */
  const wipe = $('#nkWipe');
  let navigating = false;

  function transitionTo(url) {
    if (navigating) return;
    if (reduced || !wipe) { location.href = url; return; }
    navigating = true;
    closeAll();
    wipe.classList.remove('is-revealing');
    requestAnimationFrame(() => wipe.classList.add('is-covering'));
    setTimeout(() => { location.href = url; }, 640);   // panels cover by ~640ms
  }

  // entrance: if we arrived via wipe (flag) or fresh, sweep panels away
  if (wipe && !reduced) {
    try {
      if (sessionStorage.getItem('nk-wipe')) {
        sessionStorage.removeItem('nk-wipe');
        wipe.classList.add('is-covering');
        requestAnimationFrame(() => requestAnimationFrame(() => {
          wipe.classList.remove('is-covering');
          wipe.classList.add('is-revealing');
          setTimeout(() => wipe.classList.remove('is-revealing'), 800);
        }));
      }
    } catch (e) {}
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:') ||
        a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) return;   // same-page anchor
    e.preventDefault();
    try { sessionStorage.setItem('nk-wipe', '1'); } catch (err) {}
    transitionTo(a.href);
  });
  addEventListener('pageshow', e => {                    // bfcache restore: reset wipe
    if (e.persisted) { navigating = false; wipe?.classList.remove('is-covering', 'is-revealing'); }
  });

  /* ─────────────── 3 · HEADER scroll behaviour ─────────────── */
  const header = $('#nkHeader'), scrollBar = $('#nkScrollBar');
  let lastY = scrollY, ticking = false;
  function onScroll() {
    const y = scrollY;
    header?.classList.toggle('is-scrolled', y > 24);
    if (header && !document.body.classList.contains('nk-locked')) {
      if (y > 420 && y > lastY + 6) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y <= 420) header.classList.remove('is-hidden');
    }
    const max = document.documentElement.scrollHeight - innerHeight;
    if (scrollBar) scrollBar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    lastY = y; ticking = false;
  }
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ─────────────── 4 · MEGA-MENUS ─────────────── */
  const megas = $$('[data-mega]');
  let closeTimer;
  function setMega(mega, open) {
    mega.classList.toggle('is-open', open);
    $('.nk-mega__btn', mega)?.setAttribute('aria-expanded', open);
  }
  function closeMegas(except) { megas.forEach(m => { if (m !== except) setMega(m, false); }); }

  megas.forEach(mega => {
    const btn = $('.nk-mega__btn', mega);
    if (finePointer) {
      mega.addEventListener('mouseenter', () => { clearTimeout(closeTimer); closeMegas(mega); setMega(mega, true); });
      mega.addEventListener('mouseleave', () => { closeTimer = setTimeout(() => setMega(mega, false), 160); });
    }
    btn?.addEventListener('click', () => {
      const willOpen = !mega.classList.contains('is-open');
      closeMegas(mega); setMega(mega, willOpen);
    });
    mega.addEventListener('focusin', () => { closeMegas(mega); setMega(mega, true); });
    mega.addEventListener('focusout', e => { if (!mega.contains(e.relatedTarget)) setMega(mega, false); });
  });
  document.addEventListener('click', e => { if (!e.target.closest('[data-mega]')) closeMegas(); });

  /* ─────────────── 5 · MOBILE DRAWER ─────────────── */
  const drawer = $('#nkDrawer'), scrim = $('#nkScrim'), burger = $('#nkBurger');
  let lastFocus = null;

  function openDrawer() {
    if (!drawer || !scrim) return;
    lastFocus = document.activeElement;
    scrim.hidden = false;
    requestAnimationFrame(() => scrim.classList.add('is-on'));
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    burger?.setAttribute('aria-expanded', 'true');
    burger?.setAttribute('aria-label', 'Close menu');
    document.body.classList.add('nk-locked');
    // cinematic stagger
    $$('.nk-drawer__nav a', drawer).forEach((a, i) => a.style.transitionDelay = reduced ? '0s' : (0.08 + i * 0.045) + 's');
    setTimeout(() => $('#nkDrawerClose')?.focus(), reduced ? 0 : 420);
  }
  function closeDrawer() {
    if (!drawer || !drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    burger?.setAttribute('aria-expanded', 'false');
    burger?.setAttribute('aria-label', 'Open menu');
    scrim.classList.remove('is-on');
    setTimeout(() => { scrim.hidden = true; }, reduced ? 0 : 460);
    document.body.classList.remove('nk-locked');
    lastFocus?.focus?.();
  }
  burger?.addEventListener('click', () =>
    drawer.classList.contains('is-open') ? closeDrawer() : openDrawer());
  $('#nkDrawerClose')?.addEventListener('click', closeDrawer);
  scrim?.addEventListener('click', closeDrawer);
  drawer?.addEventListener('click', e => { if (e.target.closest('a')) closeDrawer(); });

  /* ─────────────── 6 · SEARCH OVERLAY (⌘K / Ctrl-K) ─────────────── */
  const INDEX = [
    ['Home', '/index.html', 'NK Smile Chennai'],
    ['About NK Smile', '/about.html', 'Clinic story & standards'],
    ['Treatments', '/treatments.html', 'All dental treatments'],
    ['Dental Implants', '/treatments/dental-implants.html', 'Fixed replacements'],
    ['Braces & Orthodontics', '/treatments/orthodontics.html', 'Braces & alignment'],
    ['Clear Aligners', '/treatments/aligners.html', 'Invisible straightening'],
    ['Root Canal', '/treatments/root-canal.html', 'Root canal treatment'],
    ['Crowns & Bridges', '/treatments/crowns-and-bridges.html', 'Caps & bridges'],
    ['Cleaning & Scaling', '/treatments/cleaning-and-scaling.html', 'Scaling & hygiene'],
    ['Teeth Whitening', '/treatments/teeth-whitening.html', 'Smile brightening'],
    ['Kids Dentistry', '/treatments/kids-dentistry.html', 'Gentle care'],
    ['Doctors', '/doctors.html', 'Meet the doctors'],
    ['Gallery', '/gallery.html', 'Inside the clinic'],
    ['Reviews', '/reviews.html', '5.0 · 308 reviews'],
    ['Smile Tools', '/smile-tools.html', 'Interactive planners'],
    ['Book Appointment', '/appointment.html', 'Plan your call'],
    ['FAQ', '/faq.html', 'Costs, visits, aftercare'],
    ['Contact & Directions', '/contact.html', 'Chennai · 098408 62273'],
    ['Guides', '/guides.html', 'Learn before you decide'],
  ];
  const search = $('#nkSearch'), input = $('#nkSearchInput'), results = $('#nkSearchResults');
  let activeIdx = 0;

  function renderResults(q = '') {
    if (!results) return;
    const needle = q.trim().toLowerCase();
    const hits = INDEX.filter(([t, , d]) =>
      !needle || (t + ' ' + d).toLowerCase().includes(needle)).slice(0, 8);
    activeIdx = 0;
    results.innerHTML = hits.length
      ? hits.map(([t, href, d], i) =>
          `<li><a href="${href}" class="${i === 0 ? 'is-active' : ''}"><b>${t}</b><span>${d}</span></a></li>`).join('')
      : `<li class="nk-search__empty">No match for “${q}” — call <a href="tel:+919840862273"><b>098408 62273</b></a>, we will guide you.</li>`;
  }
  function moveActive(dir) {
    const links = $$('a', results);
    if (!links.length) return;
    links[activeIdx]?.classList.remove('is-active');
    activeIdx = (activeIdx + dir + links.length) % links.length;
    links[activeIdx].classList.add('is-active');
    links[activeIdx].scrollIntoView({ block: 'nearest' });
  }
  function openSearch() {
    if (!search) return;
    lastFocus = document.activeElement;
    search.hidden = false;
    renderResults('');
    requestAnimationFrame(() => { search.classList.add('is-on'); input?.focus(); });
    document.body.classList.add('nk-locked');
  }
  function closeSearch() {
    if (!search || search.hidden) return;
    search.classList.remove('is-on');
    setTimeout(() => { search.hidden = true; if (input) input.value = ''; }, reduced ? 0 : 380);
    document.body.classList.remove('nk-locked');
    lastFocus?.focus?.();
  }
  $('#nkSearchBtn')?.addEventListener('click', openSearch);
  $$('[data-nk-search-close]').forEach(el => el.addEventListener('click', closeSearch));
  input?.addEventListener('input', () => renderResults(input.value));
  input?.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); $$('a', results)[activeIdx]?.click(); }
  });
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); (search && !search.hidden) ? closeSearch() : openSearch();
    }
    if (e.key === 'Escape') closeAll();
  });

  /* ─────────────── 7 · GLASS DOCK ─────────────── */
  const dock = $('#nkDock');
  function revealDock() { setTimeout(() => dock?.classList.add('is-in'), reduced ? 0 : 260); }
  // hide dock while drawer/search open (CSS lock class) + near page bottom CTA zone optional
  new MutationObserver(() => {
    const locked = document.body.classList.contains('nk-locked');
    if (dock) dock.style.visibility = locked ? 'hidden' : '';
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  /* ─────────────── 8 · LIVE OPEN / CLOSED STATUS (Asia/Kolkata IST,
     never visitor-local) · Mon–Sat 10:00–13:00 & 17:30–22:00 · Sun 10:00–13:00 */
  function clinicStatus(now = new Date()) {
    const parts = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata',
      weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now).forEach(p => { parts[p.type] = p.value; });
    const day = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(parts.weekday);
    const mins = (parseInt(parts.hour, 10) % 24) * 60 + parseInt(parts.minute, 10);
    const slots = day === 0 ? [[600, 780]] : [[600, 780], [1050, 1320]];
    const fmt = m => {
      let h = Math.floor(m / 60), mm = m % 60;
      const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
      return mm ? `${h}:${String(mm).padStart(2, '0')} ${ap}` : `${h} ${ap}`;
    };
    for (const [open, close] of slots)
      if (mins >= open && mins < close)
        return { open: true, state: 'open', text: `Open now · closes ${fmt(close)}` };
    for (const [open] of slots)
      if (mins < open)
        return { open: false, state: 'closed', text: `Opens today ${fmt(open)}` };
    const nextDay = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][(day + 1) % 7];
    return { open: false, state: 'closed', text: `Opens ${nextDay} 10 AM` };
  }
  function paintStatus() {
    const s = clinicStatus();
    $$('[data-nk-status-text]').forEach(el => { el.textContent = s.text; });
    $$('[data-nk-status]').forEach(el => el.setAttribute('data-state', s.state));
    $$('.nk-status__dot, [data-nk-dot]').forEach(d => {
      d.classList.toggle('is-open', s.open);
      d.classList.toggle('is-closed', !s.open);
    });
  }
  paintStatus();
  setInterval(paintStatus, 60_000);

  /* ─────────────── helpers / API ─────────────── */
  function closeAll() { closeMegas(); closeDrawer(); closeSearch(); }
  window.NKNav = { transitionTo, openSearch, closeSearch, openDrawer, closeDrawer, closeAll, clinicStatus };
})();

/* ============================================================================
   NK SMILE — LANE 04/12 · SMOOTH SCROLL / CHOREOGRAPHY ENGINE
   Vanilla JS, zero dependencies. Pair with lane04-motion.css. API: lane04.md

   Guarantees:
   • No JS / JS error / prefers-reduced-motion  =>  content fully visible,
     native scroll, final counter/ring/bar values (markup holds final state).
   • Touch scrolling is 100% native — only mouse/trackpad *wheel* is lerped.
     Keyboard, scrollbar drag, pinch-zoom (ctrl+wheel), nested scrollers,
     modals (scroll-lock) and find-in-page are never hijacked.
   • One shared rAF ticker for lerp + parallax + pin + counters + rings.
     Scroll/resize listeners are passive and only *schedule* a frame.
   • Animations write transform / opacity only (ring: stroke-dashoffset var).
   • Lite mode auto-detects mid-tier Android (RAM/cores/save-data/network)
     plus an FPS watchdog; force with <html data-motion-lite="true">,
     ?lite=1, or NKMotion.setLite(true).
   ============================================================================ */
(function () {
  'use strict';
  if (window.NKMotion) return;                       // idempotent include

  var doc = document, docEl = doc.documentElement;
  var mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqFine = window.matchMedia('(pointer: fine)');
  var LAMBDA = 6.3;          // damping: ≈ lerp 0.10/frame @60fps, frame-rate independent
  var expoOut = function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  var state = {
    inited: false, destroyed: false,
    reduced: mqReduced.matches,
    lite: false, liteReason: '',
    // smooth-scroll
    currentY: window.scrollY || 0, targetY: window.scrollY || 0,
    gliding: false, maxScroll: 0,
    // registries
    parallaxActive: new Set(), rails: [], pins: [],
    hudLinks: new Map(), observed: new WeakSet(),
    listeners: []            // [target, type, fn, opts] for destroy()
  };

  function on(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    state.listeners.push([target, type, fn, opts]);
  }
  function emit(el, name, detail) {
    el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail || {} }));
  }

  /* ---------------------------------------------------------- lite detect */
  function detectLite() {
    if (docEl.dataset.motionLite === 'true' || window.NK_MOTION_LITE === true ||
        /[?&]lite=1\b/.test(location.search)) return 'forced';
    if (docEl.dataset.motionLite === 'false' || window.NK_MOTION_LITE === false) return '';
    var nav = navigator, conn = nav.connection || {};
    if (conn.saveData) return 'save-data';
    if (/^(slow-)?2g$/.test(conn.effectiveType || '')) return 'network';
    var score = 0;
    if (nav.deviceMemory && nav.deviceMemory <= 4) score += 2;       // ≤4GB RAM
    if (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) score += 1;
    if (!mqFine.matches && Math.min(screen.width, screen.height) <= 480) score += 1;
    if ((conn.effectiveType || '') === '3g') score += 1;
    return score >= 3 ? 'device' : '';
  }

  /* ------------------------------------------------------ shared rAF loop
     Tasks are fns(dtMs, now) returning true to stay alive. The loop runs
     ONLY while work exists — zero idle cost, zero battery drain.          */
  var tasks = new Set(), rafId = 0, lastT = 0;
  var fpsSamples = [], fpsStart = 0;
  function addTask(fn) { tasks.add(fn); ensureLoop(); }
  function ensureLoop() { if (!rafId && tasks.size) rafId = requestAnimationFrame(tick); }
  function tick(now) {
    rafId = 0;
    var dt = lastT ? Math.min(now - lastT, 50) : 16.7;
    lastT = now;
    tasks.forEach(function (fn) { if (!fn(dt, now)) tasks.delete(fn); });
    watchFps(dt, now);
    if (tasks.size) ensureLoop(); else lastT = 0;
  }
  /* FPS watchdog: if real frames stay slow while animating, drop to lite.
     Starts after 1.2s (skip load jank), ignores tab-switch gaps.          */
  function watchFps(dt, now) {
    if (state.lite || state.reduced || docEl.dataset.motionNoAutoLite === 'true') return;
    if (!fpsStart) { fpsStart = now; return; }
    if (now - fpsStart < 1200 || dt > 100) return;
    fpsSamples.push(dt);
    if (fpsSamples.length < 90) return;
    var sorted = fpsSamples.slice().sort(function (a, b) { return a - b; });
    var median = sorted[sorted.length >> 1];
    fpsSamples = []; fpsStart = now;                 // re-arm for next window
    if (median > 26) setLite(true, 'fps-watchdog');  // sustained < ~38fps
  }

  /* --------------------------------------------------------- smooth wheel
     Wheel-only lerp. Touch / keyboard / scrollbar stay native: any of
     those inputs cancels the glide and re-syncs to the real position.    */
  function measureMax() {
    state.maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
  }
  function glideTask(dt) {
    var diff = state.targetY - state.currentY;
    if (Math.abs(diff) < 0.5) {
      state.currentY = state.targetY;
      window.scrollTo(0, state.currentY);
      state.gliding = false;
      return false;
    }
    state.currentY += diff * (1 - Math.exp(-LAMBDA * dt / 1000));
    window.scrollTo(0, state.currentY);
    return true;
  }
  function glideTo(y) {
    measureMax();
    state.targetY = clamp(y, 0, state.maxScroll);
    if (!state.gliding) { state.gliding = true; addTask(glideTask); }
  }
  function cancelGlide() {
    if (!state.gliding) return;
    tasks.delete(glideTask);
    state.gliding = false;
    state.currentY = state.targetY = window.scrollY || 0;
  }
  function scrollLocked() {
    return docEl.dataset.scrollLock === 'true' ||
      getComputedStyle(doc.body).overflowY === 'hidden' ||
      getComputedStyle(docEl).overflowY === 'hidden';
  }
  function nestedScroller(el, deltaY) {
    while (el && el !== doc.body && el !== docEl) {
      if (el.dataset && el.dataset.nativeScroll !== undefined) return true;
      if (el.scrollHeight > el.clientHeight + 1) {
        var oy = getComputedStyle(el).overflowY;
        if (oy === 'auto' || oy === 'scroll') {
          var atTop = el.scrollTop <= 0, atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
          if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atEnd)) return true;
        }
      }
      el = el.parentElement;
    }
    return false;
  }
  function onWheel(e) {
    if (state.reduced || state.lite || e.ctrlKey || e.defaultPrevented) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;      // horizontal intent: native
    if (scrollLocked() || nestedScroller(e.target, e.deltaY)) return;
    var delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 16;                        // lines -> px
    else if (e.deltaMode === 2) delta *= window.innerHeight;   // pages -> px
    delta = clamp(delta, -window.innerHeight * 1.2, window.innerHeight * 1.2);
    e.preventDefault();
    if (!state.gliding) state.currentY = state.targetY = window.scrollY || 0;
    glideTo(state.targetY + delta);
  }

  /* Anchors ride the same glide (offset via data-scroll-offset on target
     or <html>, e.g. sticky-header height). Lite = native smooth.        */
  function scrollToTarget(dest, pushHash) {
    if (state.reduced) { window.scrollTo(0, dest); return; }
    if (state.lite) { window.scrollTo({ top: dest, behavior: 'smooth' }); return; }
    if (!state.gliding) state.currentY = state.targetY = window.scrollY || 0;
    glideTo(dest);
    if (pushHash) history.pushState(null, '', pushHash);
  }
  function onAnchorClick(e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.dataset.nativeAnchor !== undefined) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var target = doc.getElementById(decodeURIComponent(id));
    if (!target) return;
    e.preventDefault();
    var offset = parseFloat(target.dataset.scrollOffset || docEl.dataset.scrollOffset || 0) || 0;
    var dest = target.getBoundingClientRect().top + window.scrollY - offset;
    scrollToTarget(dest, '#' + id);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }

  /* ------------------------------------------- scroll frame (rAF-throttled)
     One read/write pass per frame: progress bar, parallax, pinned rail.
     Scroll events themselves do no layout work.                           */
  var scrollFrameQueued = false, progressEls = [];
  function queueScrollFrame() {
    if (scrollFrameQueued) return;
    scrollFrameQueued = true;
    addTask(function () { scrollFrameQueued = false; scrollFrame(); return false; });
  }
  function scrollFrame() {
    var y = window.scrollY || 0, vh = window.innerHeight;
    measureMax();
    var p = state.maxScroll ? clamp(y / state.maxScroll, 0, 1) : 0;
    for (var i = 0; i < progressEls.length; i++)
      progressEls[i].style.transform = 'scaleX(' + p.toFixed(4) + ')';

    if (!state.lite && !state.reduced) {
      state.parallaxActive.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) return;
        var speed = parseFloat(el.dataset.parallax) || 0.1;
        var offset = (vh / 2 - (r.top + r.height / 2)) * clamp(speed, -0.3, 0.3);
        el.style.setProperty('--py', offset.toFixed(1) + 'px');
      });
      state.pins.forEach(function (pin) {
        var r = pin.section.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var pp = pin.overflow ? clamp(-r.top / pin.overflow, 0, 1) : 0;
        pin.track.style.transform =
          'translate3d(' + (-pp * pin.overflow).toFixed(1) + 'px,0,0)';
        if (pin.progress) pin.progress.style.transform = 'scaleX(' + pp.toFixed(4) + ')';
      });
    }
  }
  function onScroll() {
    if (!state.gliding) state.currentY = state.targetY = window.scrollY || 0;
    queueScrollFrame();
  }

  /* ------------------------------------------------- reveal / mask / bars */
  function settle(el) {
    var done = function () { el.classList.add('is-settled'); };
    el.addEventListener('transitionend', done, { once: true });
    setTimeout(done, 2200);                            // fallback, harmless twice
  }
  function activate(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    settle(el);
    emit(el, 'nk:reveal', {});
  }
  var revealIO = null, meterIO = null, parallaxIO = null, hudIO = null;
  function makeObservers() {
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          activate(en.target);
          if (en.target.dataset.revealRepeat === undefined) revealIO.unobserve(en.target);
        } else if (en.target.dataset.revealRepeat !== undefined) {
          en.target.classList.remove('is-in', 'is-settled');
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    meterIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        meterIO.unobserve(en.target);
        var el = en.target;
        if (el.hasAttribute('data-bar')) activate(el);
        else if (el.hasAttribute('data-ring')) runRing(el);
        /* counters (data-count/data-counter) are owned by Lane07 — single
           driver, no double animation. runCounter below stays unused. */
      });
    }, { threshold: 0.35 });

    parallaxIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          state.parallaxActive.add(en.target);
          en.target.classList.add('is-parallaxing');
          queueScrollFrame();
        } else {
          state.parallaxActive.delete(en.target);
          en.target.classList.remove('is-parallaxing');
        }
      });
    }, { rootMargin: '25% 0px 25% 0px' });

    hudIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        state.hudLinks.forEach(function (link, id) {
          var active = id === en.target.id;
          link.classList.toggle('is-active', active);
          if (active) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
        emit(doc, 'nk:section', { id: en.target.id });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
  }

  /* ------------------------------------------------------ counters & ring */
  function formatCount(v, el) {
    var decimals = parseInt(el.dataset.countDecimals || '0', 10);
    var text = decimals ? v.toFixed(decimals) : String(Math.round(v));
    if (el.dataset.countFormat === 'comma' && !decimals) {
      try { text = Number(text).toLocaleString(el.dataset.countLocale || 'en-IN'); }
      catch (err) { /* keep plain digits */ }
    }
    return (el.dataset.countPrefix || '') + text + (el.dataset.countSuffix || '');
  }
  function runCounter(el) {
    if (el.dataset.countDone) return;
    el.dataset.countDone = '1';
    var finalText = el.dataset.countFinal || el.textContent.trim();
    el.dataset.countFinal = finalText;
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', finalText);
    var target = parseFloat(el.dataset.count);
    if (state.reduced || isNaN(target)) { el.textContent = finalText; return; }
    var dur = parseFloat(el.dataset.countDuration) ||
      (el.closest('[data-ring]') ? 1600 : 1800);
    if (state.lite) dur = Math.min(dur, 700);
    var start = 0;
    addTask(function (dt, now) {
      if (!start) start = now;
      var t = clamp((now - start) / dur, 0, 1);
      el.textContent = t >= 1 ? finalText : formatCount(target * expoOut(t), el);
      if (t >= 1) { emit(el, 'nk:counter-done', { value: target }); return false; }
      return true;
    });
  }
  function runRing(el) {
    if (el.dataset.ringDone) return;
    el.dataset.ringDone = '1';
    var value = parseFloat(el.dataset.ring), max = parseFloat(el.dataset.ringMax || '5');
    var ratio = clamp((isNaN(value) ? 0 : value) / (max || 5), 0, 1);
    if (state.reduced) { el.style.setProperty('--ring-p', ratio); activate(el); return; }
    el.style.setProperty('--ring-p', '0');             // rewind before .is-in paints
    activate(el);
    var dur = state.lite ? 900 : 1600, start = 0;
    addTask(function (dt, now) {
      if (!start) start = now;
      var t = clamp((now - start) / dur, 0, 1);
      el.style.setProperty('--ring-p', (ratio * expoOut(t)).toFixed(4));
      return t < 1;
    });
  }

  /* ------------------------------------------------- horizontal rail(s) */
  function railStep(rail) {
    var card = rail.querySelector('.rail__track > *');
    return card ? card.getBoundingClientRect().width + 24 : rail.clientWidth * 0.8;
  }
  function setupRail(rail) {
    if (rail.dataset.motionBound) return;
    rail.dataset.motionBound = '1';
    var section = rail.closest('[data-rail-pin]');
    var progress = section ? section.querySelector('[data-rail-progress]')
                           : doc.querySelector('[data-rail-progress]');
    var entry = { rail: rail, section: section, progress: progress };
    state.rails.push(entry);

    function syncProgress() {
      if (section && section.classList.contains('is-pinned')) return; // pin drives it
      var max = rail.scrollWidth - rail.clientWidth;
      var p = max > 0 ? clamp(rail.scrollLeft / max, 0, 1) : 0;
      if (progress) progress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    on(rail, 'scroll', function () {
      addTask(function () { syncProgress(); return false; });
    }, { passive: true });
    syncProgress();

    /* Mouse drag-to-scroll with momentum. Touch keeps native momentum;
       a drag >6px suppresses the click that would fire on release.     */
    var drag = null;
    on(rail, 'pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (section && section.classList.contains('is-pinned')) return;
      drag = { x: e.clientX, left: rail.scrollLeft, vx: 0, lastX: e.clientX, lastT: performance.now(), moved: false };
      rail.classList.add('is-dragging');
    });
    on(window, 'pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      rail.scrollLeft = drag.left - dx;
      var now = performance.now();
      if (now > drag.lastT) drag.vx = (e.clientX - drag.lastX) / (now - drag.lastT); // px/ms
      drag.lastX = e.clientX; drag.lastT = now;
    }, { passive: true });
    on(window, 'pointerup', function () {
      if (!drag) return;
      var vx = drag.vx, moved = drag.moved;
      drag = null;
      rail.classList.remove('is-dragging');
      if (moved) {
        var swallow = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
        rail.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(function () { rail.removeEventListener('click', swallow, true); }, 350);
      }
      if (state.reduced || Math.abs(vx) < 0.05) return;
      var velocity = -vx * 16.7;                       // px/frame
      addTask(function (dt) {
        rail.scrollLeft += velocity * (dt / 16.7);
        velocity *= Math.pow(0.94, dt / 16.7);
        return Math.abs(velocity) > 0.4;
      });
    });

    /* Prev/next buttons anywhere with data-rail-prev / data-rail-next
       (optionally data-rail-target="#id" to bind a specific rail).     */
    doc.querySelectorAll('[data-rail-prev],[data-rail-next]').forEach(function (btn) {
      if (btn.dataset.motionBound) return;
      var targetSel = btn.dataset.railTarget;
      if (targetSel && doc.querySelector(targetSel) !== rail) return;
      btn.dataset.motionBound = '1';
      on(btn, 'click', function () {
        var dir = btn.hasAttribute('data-rail-next') ? 1 : -1;
        if (section && section.classList.contains('is-pinned')) {
          scrollToTarget((window.scrollY || 0) + dir * railStep(rail));
        } else {
          rail.scrollBy({ left: dir * railStep(rail),
                          behavior: state.reduced ? 'auto' : 'smooth' });
        }
      });
    });
  }

  /* Pinned cinematic mode: desktop + fine pointer + full motion only.
     Section grows by the track overflow; sticky viewport holds still
     while translateX scrubs. Resize / lite / reduced => back to native. */
  function layoutPins() {
    state.pins = [];
    state.rails.forEach(function (entry) {
      var section = entry.section;
      if (!section) return;
      section.classList.remove('is-pinned');
      section.style.height = '';
      var track = entry.rail.querySelector('.rail__track');
      if (!track) return;
      track.style.transform = '';
      var canPin = !state.lite && !state.reduced && mqFine.matches &&
                   window.innerWidth >= 1024;
      if (!canPin) return;
      var overflow = track.scrollWidth - entry.rail.clientWidth;
      if (overflow <= 40) return;                      // fits already: no pin
      section.classList.add('is-pinned');
      section.style.height = (window.innerHeight + overflow) + 'px';
      state.pins.push({ section: section, track: track,
                        overflow: overflow, progress: entry.progress });
    });
    measureMax();
    queueScrollFrame();
  }

  /* ------------------------------------------------------------ HUD rail */
  function setupHud() {
    var hud = doc.querySelector('[data-hud]');
    if (!hud || hud.dataset.motionBound) return;
    hud.dataset.motionBound = '1';
    var existing = hud.querySelectorAll('a.hud__link[href^="#"]');
    if (existing.length) {
      existing.forEach(function (a) { state.hudLinks.set(a.getAttribute('href').slice(1), a); });
    } else {
      doc.querySelectorAll('[data-section][id]').forEach(function (sec) {
        var a = doc.createElement('a');
        a.className = 'hud__link';
        a.href = '#' + sec.id;
        a.setAttribute('aria-label', sec.dataset.sectionLabel || sec.id);
        var label = doc.createElement('span');
        label.className = 'hud__label';
        label.textContent = sec.dataset.sectionLabel || sec.id;
        var dot = doc.createElement('span');
        dot.className = 'hud__dot';
        a.appendChild(label); a.appendChild(dot);
        hud.appendChild(a);
        state.hudLinks.set(sec.id, a);
      });
    }
    if (state.hudLinks.size < 2) return;
    hud.classList.add('is-ready');
    state.hudLinks.forEach(function (link, id) {
      var sec = doc.getElementById(id);
      if (sec) hudIO.observe(sec);
    });
  }

  /* ------------------------------------------------------------- scanning */
  function scan(root) {
    root = root || doc;
    /* Stagger groups: direct children only, index -> --i, step -> var. */
    root.querySelectorAll('[data-stagger]').forEach(function (parent) {
      var step = parseFloat(parent.dataset.stagger);
      if (step) parent.style.setProperty('--stagger-step', step + 'ms');
      var kids = parent.querySelectorAll(
        ':scope > [data-reveal], :scope > [data-mask], :scope > [data-bar]');
      kids.forEach(function (kid, i) { kid.style.setProperty('--i', i); });
    });
    root.querySelectorAll('[data-delay]').forEach(function (el) {
      el.style.setProperty('--delay', parseFloat(el.dataset.delay) + 'ms');
    });

    /* Hero intro fires on load, never waits for IO. Pair data-intro with
       data-reveal or data-mask on the same element.                     */
    var intros = root.querySelectorAll('[data-intro]:not(.is-in)');
    if (intros.length) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          intros.forEach(function (el) { activate(el); });
        });
      });
    }

    if (state.reduced) {
      /* Final state immediately; CSS reduced block also enforces this. */
      root.querySelectorAll('[data-reveal],[data-mask],[data-bar],[data-ring]')
        .forEach(function (el) { el.classList.add('is-in', 'is-settled'); });
      root.querySelectorAll('[data-ring]').forEach(runRing);
      return;
    }

    root.querySelectorAll('[data-reveal],[data-mask]').forEach(function (el) {
      if (el.hasAttribute('data-intro') || state.observed.has(el)) return;
      state.observed.add(el);
      revealIO.observe(el);
    });
    root.querySelectorAll('[data-ring],[data-bar]').forEach(function (el) {
      if (state.observed.has(el)) return;
      state.observed.add(el);
      meterIO.observe(el);
    });
    if (!state.lite) {
      root.querySelectorAll('[data-parallax]').forEach(function (el) {
        if (state.observed.has(el)) return;
        state.observed.add(el);
        parallaxIO.observe(el);
      });
    }
    root.querySelectorAll('[data-rail]').forEach(setupRail);
    progressEls = Array.prototype.slice.call(
      doc.querySelectorAll('.scroll-progress,[data-scroll-progress]'));
    setupHud();
    layoutPins();
    queueScrollFrame();
  }

  /* ------------------------------------------------------------ lite mode */
  function setLite(onLite, reason) {
    if (state.lite === onLite) return;
    state.lite = onLite;
    state.liteReason = onLite ? (reason || 'manual') : '';
    docEl.classList.toggle('is-lite', onLite);
    if (onLite) {
      cancelGlide();
      state.parallaxActive.forEach(function (el) {
        el.style.setProperty('--py', '0px');
        el.classList.remove('is-parallaxing');
      });
      state.parallaxActive.clear();
    }
    layoutPins();
    if (!onLite && state.inited) {
      scan(doc);                                       // re-arm parallax etc.
      doc.querySelectorAll('[data-parallax]').forEach(function (el) {
        var r = el.getBoundingClientRect();            // IO won't re-fire for
        if (r.bottom > -window.innerHeight * 0.25 &&   // already-visible els
            r.top < window.innerHeight * 1.25) {
          state.parallaxActive.add(el);
          el.classList.add('is-parallaxing');
        }
      });
      queueScrollFrame();
    }
    emit(doc, 'nk:lite', { lite: onLite, reason: state.liteReason });
  }

  /* ----------------------------------------------------------------- init */
  function init() {
    if (state.inited) { scan(doc); return; }
    state.inited = true;
    state.reduced = mqReduced.matches;
    var liteReason = detectLite();
    state.lite = !!liteReason;
    state.liteReason = liteReason;
    docEl.classList.toggle('is-lite', state.lite);
    docEl.dataset.motion = state.reduced ? 'reduced' : 'on';
    makeObservers();

    on(window, 'wheel', onWheel, { passive: false });
    on(window, 'scroll', onScroll, { passive: true });
    on(doc, 'click', onAnchorClick);
    /* Native inputs always win over the glide. */
    on(window, 'touchstart', cancelGlide, { passive: true });
    on(window, 'pointerdown', function (e) {
      if (e.clientX >= docEl.clientWidth) cancelGlide();   // scrollbar grab
    }, { passive: true });
    on(window, 'keydown', function (e) {
      if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(e.key) &&
          !/INPUT|TEXTAREA|SELECT/.test(doc.activeElement && doc.activeElement.tagName || ''))
        cancelGlide();
    });
    var resizeQueued = false;
    on(window, 'resize', function () {
      if (resizeQueued) return;
      resizeQueued = true;
      requestAnimationFrame(function () {
        resizeQueued = false;
        cancelGlide();
        layoutPins();
        queueScrollFrame();
      });
    }, { passive: true });
    on(window, 'load', function () { layoutPins(); queueScrollFrame(); });
    on(doc, 'visibilitychange', function () { if (doc.hidden) cancelGlide(); });
    on(mqReduced, 'change', function () {
      state.reduced = mqReduced.matches;
      docEl.dataset.motion = state.reduced ? 'reduced' : 'on';
      if (state.reduced) { cancelGlide(); scan(doc); }
      layoutPins();
    });

    measureMax();
    scan(doc);
  }

  function destroy() {
    cancelGlide();
    tasks.clear();
    if (rafId) cancelAnimationFrame(rafId);
    state.listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    state.listeners = [];
    [revealIO, meterIO, parallaxIO, hudIO].forEach(function (io) { if (io) io.disconnect(); });
    doc.querySelectorAll('.is-in,.is-settled').forEach(function (el) {
      el.classList.remove('is-in', 'is-settled');
    });
    doc.querySelectorAll('[data-rail-pin]').forEach(function (s) {
      s.classList.remove('is-pinned'); s.style.height = '';
    });
    doc.querySelectorAll('.rail__track').forEach(function (t) { t.style.transform = ''; });
    doc.querySelectorAll('[data-count]').forEach(function (el) {
      if (el.dataset.countFinal) el.textContent = el.dataset.countFinal;
    });
    docEl.removeAttribute('data-motion');
    docEl.classList.remove('is-lite');
    state.inited = false;
    state.destroyed = true;
  }

  window.NKMotion = {
    version: '1.0.0',
    init: init,
    refresh: function (root) { if (state.inited) scan(root || doc); else init(); },
    destroy: destroy,
    setLite: function (v) { setLite(!!v, 'manual'); },
    scrollTo: function (dest) {
      var y = typeof dest === 'number' ? dest
        : (typeof dest === 'string' ? doc.querySelector(dest) : dest);
      if (typeof y !== 'number') {
        if (!y) return;
        var offset = parseFloat(y.dataset.scrollOffset || docEl.dataset.scrollOffset || 0) || 0;
        y = y.getBoundingClientRect().top + window.scrollY - offset;
      }
      scrollToTarget(y);
    },
    get lite() { return state.lite; },
    get reduced() { return state.reduced; }
  };

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ==========================================================================
   NK SMILE 2030 — LANE 05 · MICRO-INTERACTIONS ENGINE
   Magnetic buttons · 2D spotlight/glare (NO 3D) · orbital cursor (desktop)
   Velocity marquee · accordion · back-to-top progress ring · icon draw-on

   Design: one shared rAF ticker, passive listeners, transform/opacity only,
   IntersectionObserver gating (off-screen work costs zero), full teardown
   via NKMicro.destroy(), re-scan via NKMicro.refresh() for page transitions.
   Touch-safe: magnetic/spotlight/cursor simply never initialise on coarse pointers.
   ========================================================================== */
(function () {
  'use strict';

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');
  var FINE = window.matchMedia('(hover: hover) and (pointer: fine)');
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  /* ---------- shared rAF ticker ---------- */
  var tickers = new Set(), rafId = null, lastT = 0;
  function loop(t) {
    rafId = requestAnimationFrame(loop);
    var dt = Math.min(50, t - (lastT || t)); lastT = t;
    tickers.forEach(function (fn) { fn(dt, t); });
  }
  function addTicker(fn) {
    tickers.add(fn);
    if (!rafId && !document.hidden) { lastT = 0; rafId = requestAnimationFrame(loop); }
    return function () { tickers.delete(fn); if (!tickers.size && rafId) { cancelAnimationFrame(rafId); rafId = null; } };
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = null; }
    else if (!document.hidden && tickers.size && !rafId) { lastT = 0; rafId = requestAnimationFrame(loop); }
  });

  var cleanups = [];
  function on(el, ev, fn, opts) {
    el.addEventListener(ev, fn, opts);
    cleanups.push(function () { el.removeEventListener(ev, fn, opts); });
  }

  /* ======================================================================
     MAGNETIC BUTTONS — pull toward cursor, spring home on leave
     ====================================================================== */
  function initMagnetic(scope) {
    if (!FINE.matches || REDUCED.matches) return;
    scope.querySelectorAll('[data-magnetic]:not([data-nk-init])').forEach(function (el) {
      el.dataset.nkInit = '1';
      var strength = parseFloat(el.getAttribute('data-magnetic-strength')) || 0.35;
      var radius = parseFloat(el.getAttribute('data-magnetic-radius')) || 90;
      var tx = 0, ty = 0, cx = 0, cy = 0, active = false, stop = null;

      function tick() {
        cx = lerp(cx, tx, 0.16); cy = lerp(cy, ty, 0.16);
        el.style.setProperty('--mag-x', cx.toFixed(2) + 'px');
        el.style.setProperty('--mag-y', cy.toFixed(2) + 'px');
        if (!active && Math.abs(cx) < 0.05 && Math.abs(cy) < 0.05 && stop) {
          el.style.removeProperty('--mag-x'); el.style.removeProperty('--mag-y');
          stop(); stop = null;
        }
      }
      function ensure() { if (!stop) stop = addTicker(tick); }

      on(el, 'pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        var dist = Math.hypot(dx, dy);
        var pull = clamp(1 - dist / (Math.max(r.width, r.height) / 2 + radius), 0.25, 1);
        tx = dx * strength * pull; ty = dy * strength * pull;
        active = true; ensure();
        /* feed the in-button glow */
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      }, { passive: true });
      on(el, 'pointerleave', function () { tx = 0; ty = 0; active = false; ensure(); });
    });
  }

  /* ======================================================================
     2D SPOTLIGHT / GLARE CARDS — gradient glow follows pointer.
     NO 3D (Sir, 24 Dec 11:18 IST): translate/opacity/custom-props only.
     Opt-in via [data-spotlight]; legacy card classes get no JS transform.
     ====================================================================== */
  function initSpotlight(scope) {
    if (!FINE.matches || REDUCED.matches) return;
    scope.querySelectorAll('[data-spotlight]:not([data-nk-init])').forEach(function (el) {
      el.dataset.nkInit = '1';
      on(el, 'pointerenter', function () { el.style.setProperty('--spot-o', '1'); }, { passive: true });
      on(el, 'pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      }, { passive: true });
      on(el, 'pointerleave', function () { el.style.setProperty('--spot-o', '0'); }, { passive: true });
    });
  }

  /* ======================================================================
     ORBITAL CURSOR — dot snaps, ring + satellite trail with lag (desktop)
     ====================================================================== */
  var cursorBuilt = false;
  function initCursor() {
    if (cursorBuilt || !FINE.matches || REDUCED.matches) return;
    if (document.body.hasAttribute('data-no-cursor')) return;
    cursorBuilt = true;

    var dot = document.createElement('div'); dot.className = 'nk-cursor'; dot.setAttribute('aria-hidden', 'true');
    var ring = document.createElement('div'); ring.className = 'nk-cursor-ring'; ring.setAttribute('aria-hidden', 'true');
    var label = document.createElement('span'); label.className = 'nk-cursor__label';
    ring.appendChild(label);
    document.body.appendChild(dot); document.body.appendChild(ring);
    cleanups.push(function () { dot.remove(); ring.remove(); document.documentElement.classList.remove('nk-cursor-on'); cursorBuilt = false; });

    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, shown = false;
    on(window, 'pointermove', function (e) {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      mx = e.clientX; my = e.clientY;
      if (!shown) {
        shown = true; rx = mx; ry = my;
        dot.style.opacity = '1'; ring.style.opacity = '1';
        document.documentElement.classList.add('nk-cursor-on');
      }
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
    }, { passive: true });
    on(document, 'mouseleave', function () {
      shown = false; dot.style.opacity = '0'; ring.style.opacity = '0';
      document.documentElement.classList.remove('nk-cursor-on');
    });
    on(window, 'pointerdown', function () { ring.classList.add('is-down'); }, { passive: true });
    on(window, 'pointerup', function () { ring.classList.remove('is-down'); }, { passive: true });

    /* hover states via delegation — survives dynamic content */
    on(document, 'pointerover', function (e) {
      var labelled = e.target.closest('[data-cursor-label]');
      var interactive = e.target.closest('a,button,[data-cursor],input,textarea,select,label,.nk-acc__btn');
      if (labelled) {
        label.textContent = labelled.getAttribute('data-cursor-label');
        ring.classList.add('is-label'); ring.classList.remove('is-hover');
        dot.style.opacity = '0';
      } else {
        ring.classList.remove('is-label');
        ring.classList.toggle('is-hover', !!interactive);
        if (shown) dot.style.opacity = '1';
      }
    }, { passive: true });

    cleanups.push(addTicker(function () {
      rx = lerp(rx, mx, 0.18); ry = lerp(ry, my, 0.18);
      ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
    }));
  }

  /* ======================================================================
     VELOCITY MARQUEE — base drift + scroll-velocity surge, seamless wrap
     ====================================================================== */
  function initMarquee(scope) {
    scope.querySelectorAll('[data-marquee]:not([data-nk-init])').forEach(function (wrap) {
      wrap.dataset.nkInit = '1';
      var track = wrap.querySelector('.nk-marquee__track');
      var group = wrap.querySelector('.nk-marquee__group');
      if (!track || !group) return;

      /* clone groups until track is at least 2x viewport, min 2 for wrap */
      function fill() {
        var need = Math.max(2, Math.ceil((wrap.clientWidth * 2) / Math.max(1, group.offsetWidth)) + 1);
        while (track.children.length < need) track.appendChild(group.cloneNode(true));
        while (track.children.length > need) track.removeChild(track.lastElementChild);
        Array.prototype.forEach.call(track.children, function (g, i) {
          if (i > 0) g.setAttribute('aria-hidden', 'true');
        });
      }
      fill();
      wrap.classList.add('is-live');

      var speed = parseFloat(wrap.getAttribute('data-marquee-speed')) || 60; /* px/s */
      var dir = wrap.getAttribute('data-marquee-dir') === 'right' ? 1 : -1;
      var x = 0, vel = 0, lastScroll = window.scrollY, visible = true, hovered = false;
      var pauseHover = wrap.hasAttribute('data-marquee-pause');

      if (REDUCED.matches) { x = 0; track.style.transform = 'translate3d(0,0,0)'; return; }

      var io = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0 });
      io.observe(wrap);
      cleanups.push(function () { io.disconnect(); });
      if (pauseHover) {
        on(wrap, 'pointerenter', function () { hovered = true; }, { passive: true });
        on(wrap, 'pointerleave', function () { hovered = false; }, { passive: true });
      }
      var resizeT;
      on(window, 'resize', function () { clearTimeout(resizeT); resizeT = setTimeout(fill, 180); }, { passive: true });

      cleanups.push(addTicker(function (dt) {
        if (!visible) return;
        var sy = window.scrollY;
        vel = lerp(vel, clamp((sy - lastScroll) * 1.2, -70, 70), 0.08);
        lastScroll = sy;
        var boost = hovered ? 0 : 1;
        /* scroll down surges the marquee forward, scroll up brakes/reverses it */
        x += dir * (speed * boost + vel * 10) * (dt / 1000);
        var w = group.offsetWidth;
        if (w > 0) { x = ((x % w) + w) % w; if (dir < 0) x -= w; }
        track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      }));
    });
  }

  /* ======================================================================
     ACCORDION — aria-correct, optional single-open, deep-link friendly
     ====================================================================== */
  function initAccordion(scope) {
    scope.querySelectorAll('[data-accordion]:not([data-nk-init])').forEach(function (acc) {
      acc.dataset.nkInit = '1';
      var single = acc.getAttribute('data-single') !== 'false';
      var items = Array.prototype.slice.call(acc.querySelectorAll('.nk-acc__item'));
      items.forEach(function (item, i) {
        var btn = item.querySelector('.nk-acc__btn');
        var panel = item.querySelector('.nk-acc__panel');
        if (!btn || !panel) return;
        if (!panel.id) panel.id = 'nk-acc-panel-' + Math.random().toString(36).slice(2, 8) + '-' + i;
        btn.setAttribute('aria-controls', panel.id);
        panel.setAttribute('role', 'region');
        var startOpen = item.classList.contains('is-open') || btn.getAttribute('aria-expanded') === 'true';
        item.classList.toggle('is-open', startOpen);
        btn.setAttribute('aria-expanded', String(startOpen));

        on(btn, 'click', function () {
          var willOpen = !item.classList.contains('is-open');
          if (single && willOpen) items.forEach(function (o) {
            if (o !== item) {
              o.classList.remove('is-open');
              var ob = o.querySelector('.nk-acc__btn');
              if (ob) ob.setAttribute('aria-expanded', 'false');
            }
          });
          item.classList.toggle('is-open', willOpen);
          btn.setAttribute('aria-expanded', String(willOpen));
        });
      });
    });
  }

  /* ======================================================================
     BACK-TO-TOP — progress ring, auto-created unless opted out / provided
     ====================================================================== */
  var topBuilt = false;
  function initBackTop() {
    if (topBuilt || document.body.hasAttribute('data-no-backtop')) return;
    topBuilt = true;
    var btn = document.querySelector('[data-back-to-top]');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nk-top';
      btn.setAttribute('data-back-to-top', '');
      btn.setAttribute('aria-label', 'Back to top');
      btn.innerHTML =
        '<svg class="ring" viewBox="0 0 56 56" aria-hidden="true">' +
        '<defs><linearGradient id="nk-top-grad" x1="0" y1="0" x2="56" y2="56" gradientUnits="userSpaceOnUse">' +
        '<stop offset="0" stop-color="#2FA8A6"/><stop offset=".55" stop-color="#0E8C8F"/>' +
        '<stop offset="1" stop-color="#075E63"/></linearGradient></defs>' +
        '<circle class="ring__track" cx="28" cy="28" r="26"/>' +
        '<circle class="ring__bar" cx="28" cy="28" r="26"/></svg>' +
        '<svg class="nk-icon" aria-hidden="true"><use href="lanes/icons.svg#arrow-up"/></svg>';
      document.body.appendChild(btn);
      cleanups.push(function () { btn.remove(); topBuilt = false; });
    }
    var ticking = false;
    function update() {
      ticking = false;
      var max = document.documentElement.scrollHeight - innerHeight;
      var p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
      btn.style.setProperty('--progress', p.toFixed(4));
      btn.classList.toggle('is-show', window.scrollY > innerHeight * 0.6);
    }
    on(window, 'scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    on(btn, 'click', function () {
      window.scrollTo({ top: 0, behavior: REDUCED.matches ? 'auto' : 'smooth' });
    });
    update();
  }

  /* ======================================================================
     ICON DRAW-ON + RANGE FILL + BUTTON RIPPLE (supporting micro)
     ====================================================================== */
  function initIconDraw(scope) {
    var els = scope.querySelectorAll('[data-icon-draw]:not(.is-in)');
    if (!els.length) return;
    if (REDUCED.matches || !('IntersectionObserver' in window)) {
      els.forEach(function (e) { e.classList.add('is-in'); }); return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en, i) {
        if (en.isIntersecting) {
          en.target.style.transitionDelay = (i % 6) * 70 + 'ms';
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.35, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (e) { io.observe(e); });
    cleanups.push(function () { io.disconnect(); });
  }

  function initRanges(scope) {
    scope.querySelectorAll('.nk-range:not([data-nk-init])').forEach(function (r) {
      r.dataset.nkInit = '1';
      function paint() {
        var min = parseFloat(r.min) || 0, max = parseFloat(r.max) || 100;
        r.style.setProperty('--fill', ((r.value - min) / (max - min) * 100) + '%');
      }
      on(r, 'input', paint, { passive: true }); paint();
    });
  }

  function initRipple(scope) {
    if (REDUCED.matches) return;
    scope.querySelectorAll('[data-ripple]:not([data-nk-init])').forEach(function (el) {
      el.dataset.nkInit = '1';
      on(el, 'pointerdown', function (e) {
        var r = el.getBoundingClientRect();
        var s = document.createElement('span');
        var d = Math.max(r.width, r.height) * 2.2;
        s.className = 'nk-ripple';
        s.style.width = s.style.height = d + 'px';
        s.style.left = (e.clientX - r.left) + 'px';
        s.style.top = (e.clientY - r.top) + 'px';
        el.appendChild(s);
        setTimeout(function () { s.remove(); }, 700);
      }, { passive: true });
    });
  }

  /* ======================================================================
     PUBLIC API
     ====================================================================== */
  function init(scope) {
    scope = scope || document;
    initMagnetic(scope); initSpotlight(scope); initMarquee(scope);
    initAccordion(scope); initIconDraw(scope); initRanges(scope); initRipple(scope);
    initCursor(); initBackTop();
  }
  function destroy() {
    cleanups.splice(0).forEach(function (fn) { try { fn(); } catch (e) {} });
    tickers.clear();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    document.querySelectorAll('[data-nk-init]').forEach(function (e) { e.removeAttribute('data-nk-init'); });
  }

  window.NKMicro = { init: init, refresh: init, destroy: destroy, version: '1.0.0' };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(document); });
  } else { init(document); }
})();

/* Lane07 unified motion integrated copy (compat mode) */
/* ════════════════════════════════════════════════════════════════════
   NK SMILE · LANE 07/50 — UNIFIED MOTION ENGINE (vanilla, no deps)
   ONE rAF ticker drives: smooth-scroll glide · parallax · marquee ·
   magnetic · cursor glow · counters · dock · progress.
   IntersectionObserver arms everything; scroll/pointer listeners are
   passive and only schedule work. Writes: transform/opacity/text.
   Geometry is cached (refresh/resize) — zero getBoundingClientRect
   in the frame loop ⇒ no layout thrash, 60fps on mid Android.

   COMPAT MODE: if legacy engines (window.NKMotion / NKMicro) are
   still loaded, Lane 07 auto-runs only what legacy cannot do today
   (counters for data-counter markup, fast preloader cap, dock
   auto-hide) and leaves the rest to legacy — safe to drop in now.
   Full mode activates once old motion blocks are removed.
   API: window.NKMotion7 { refresh(root), destroy(), scrollTo(x),
          setLite(bool), lite, reduced, mode, version }
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.NKMotion7) return;
  var doc = document, docEl = doc.documentElement, win = window;
  var mqReduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  var mqFine = win.matchMedia('(hover:hover) and (pointer:fine)');
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var expoOut = function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };
  var easeIO = function (t) { return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2; };

  var legacy = !!(win.NKMotion || win.NKMicro);
  var S = {
    mode: legacy ? 'compat' : 'full',
    reduced: mqReduced.matches, fine: mqFine.matches,
    lite: false, inited: false, destroyed: false,
    cleanups: [], observers: [],
    scrollY: win.scrollY || 0, velocity: 0, lastY: win.scrollY || 0,
    maxScroll: 0, vh: win.innerHeight
  };
  function on(el, ev, fn, opts) {
    el.addEventListener(ev, fn, opts);
    S.cleanups.push(function () { el.removeEventListener(ev, fn, opts); });
  }
  function emit(name, detail) {
    try { doc.dispatchEvent(new CustomEvent(name, { detail: detail || {} })); } catch (e) {}
  }

  /* ── lite detection: save-data, weak hardware, or fps watchdog ── */
  function detectLite() {
    if (docEl.dataset.m7Lite === 'true' || win.NK_MOTION_LITE === true) return 'forced';
    if (docEl.dataset.m7Lite === 'false') return '';
    var c = navigator.connection;
    if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return 'network';
    if ((navigator.hardwareConcurrency || 8) <= 2) return 'cpu';
    if ((navigator.deviceMemory || 8) <= 1) return 'memory';
    return '';
  }
  function setLite(v, why) {
    if (S.lite === v) return;
    S.lite = v;
    docEl.classList.toggle('m7-lite', v);
    docEl.classList.toggle('m7-native-smooth', v || S.reduced);
    if (v) { cancelGlide(); clearParallax(); }
    emit('nk7:lite', { lite: v, why: why || '' });
  }

  /* ── THE one ticker ─────────────────────────────────────────────
     Tasks return true to stay alive. dt clamped (tab-switch safe).
     FPS watchdog: sustained <45fps for ~90 frames ⇒ lite tier.     */
  var tasks = new Set(), rafId = 0, lastT = 0, slowFrames = 0;
  function ensureLoop() { if (!rafId && tasks.size && !doc.hidden) rafId = requestAnimationFrame(tick); }
  function addTask(fn) { tasks.add(fn); ensureLoop(); return function () { tasks.delete(fn); }; }
  function tick(now) {
    rafId = 0;
    var dt = lastT ? Math.min(now - lastT, 50) : 16.7;
    lastT = now;
    if (!S.lite && !S.reduced && dt > 22) { if (++slowFrames > 90) setLite(true, 'fps'); }
    else if (slowFrames > 0) slowFrames--;
    tasks.forEach(function (fn) { if (fn(dt, now) === false) tasks.delete(fn); });
    if (tasks.size) ensureLoop(); else lastT = 0;
  }
  on(doc, 'visibilitychange', function () {
    if (doc.hidden) { if (rafId) cancelAnimationFrame(rafId); rafId = 0; lastT = 0; cancelGlide(); }
    else ensureLoop();
  });

  /* ── geometry cache: measured on refresh/resize/load, never/frame ── */
  var parallaxEls = [], progressEls = [], dockEl = null, footerEl = null;
  function measure() {
    S.vh = win.innerHeight;
    S.maxScroll = Math.max(0, docEl.scrollHeight - S.vh);
    var y = win.scrollY || 0;
    parallaxEls.forEach(function (p) {
      var r = p.el.getBoundingClientRect();
      p.top = r.top + y; p.height = r.height;
    });
  }
  var measureQueued = false;
  function queueMeasure() {
    if (measureQueued) return; measureQueued = true;
    addTask(function () { measureQueued = false; measure(); return false; });
  }

  /* ── scroll frame: progress + parallax + dock + velocity ──────── */
  var scrollQueued = false;
  function queueScroll() {
    if (scrollQueued) return; scrollQueued = true;
    addTask(function () { scrollQueued = false; scrollFrame(); return false; });
  }
  function scrollFrame() {
    var y = win.scrollY || 0;
    S.velocity = lerp(S.velocity, y - S.lastY, .35);
    S.lastY = y; S.scrollY = y;
    var p = S.maxScroll ? clamp(y / S.maxScroll, 0, 1) : 0;
    for (var i = 0; i < progressEls.length; i++) {
      progressEls[i].style.transform = 'scaleX(' + p.toFixed(4) + ')';
      progressEls[i].classList.toggle('is-on', y > 40);
    }
    if (!S.lite && !S.reduced && S.mode === 'full') {
      var mid = y + S.vh / 2, cap = 44;
      for (var j = 0; j < parallaxEls.length; j++) {
        var it = parallaxEls[j];
        if (!it.active) continue;
        var off = clamp((mid - (it.top + it.height / 2)) * it.speed, -cap, cap);
        if (Math.abs(off - it.last) > .1) {
          it.last = off;
          it.el.style.setProperty('--m7-py', off.toFixed(1) + 'px');
        }
      }
    }
    dockFrame(y);
  }
  on(win, 'scroll', queueScroll, { passive: true });
  on(win, 'resize', function () { queueMeasure(); queueScroll(); }, { passive: true });
  on(win, 'load', function () { queueMeasure(); queueScroll(); });

  /* ── smooth scroll feel ─────────────────────────────────────────
     Anchor glide always (full mode). Wheel lerp ONLY on fine pointer
     + html[data-m7-smooth="wheel"] (opt-in: hijacking wheel is the
     #1 smoothness complaint when wrong). Touch/keyboard/scrollbar/
     pinch/nested scrollers/modals are never touched.               */
  var glide = null; // {from,to,start,dur,hash}
  function cancelGlide() { glide = null; }
  function scrollToY(dest, hash) {
    dest = clamp(dest, 0, S.maxScroll || dest);
    if (S.reduced) { win.scrollTo(0, dest); if (hash) history.pushState(null, '', hash); return; }
    if (S.lite || S.mode !== 'full') {
      win.scrollTo({ top: dest, behavior: 'smooth' });
      if (hash) history.pushState(null, '', hash);
      return;
    }
    var from = win.scrollY || 0, dist = Math.abs(dest - from);
    if (dist < 2) return;
    glide = { from: from, to: dest, start: 0, hash: hash,
              dur: clamp(420 + dist * .32, 480, 1150) };
    addTask(function (dt, now) {
      if (!glide) return false;
      if (!glide.start) glide.start = now;
      var t = clamp((now - glide.start) / glide.dur, 0, 1);
      win.scrollTo(0, lerp(glide.from, glide.to, easeIO(t)));
      if (t >= 1) { if (glide.hash) history.pushState(null, '', glide.hash); glide = null; return false; }
      return true;
    });
  }
  function scrollLocked() {
    return docEl.dataset.scrollLock === 'true' ||
      doc.body.classList.contains('nk-locked') || doc.body.style.overflow === 'hidden';
  }
  function nestedScroller(el, dy) {
    while (el && el !== doc.body) {
      if (el.dataset && el.dataset.nativeScroll !== undefined) return true;
      if (el.scrollHeight > el.clientHeight + 1) {
        var oy = getComputedStyle(el).overflowY;
        if (oy === 'auto' || oy === 'scroll') {
          var atTop = el.scrollTop <= 0, atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
          if ((dy < 0 && !atTop) || (dy > 0 && !atEnd)) return true;
        }
      }
      el = el.parentElement;
    }
    return false;
  }
  var wheelTarget = null, wheelCurrent = 0;
  function initWheel() {
    if (docEl.dataset.m7Smooth !== 'wheel') return;
    on(win, 'wheel', function (e) {
      if (S.reduced || S.lite || !S.fine || e.ctrlKey || e.defaultPrevented) return;
      if (scrollLocked() || nestedScroller(e.target, e.deltaY)) return;
      e.preventDefault();
      var delta = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * S.vh : e.deltaY;
      delta = clamp(delta, -S.vh * 1.1, S.vh * 1.1);
      if (wheelTarget === null) wheelCurrent = wheelTarget = win.scrollY || 0;
      wheelTarget = clamp(wheelTarget + delta, 0, S.maxScroll);
      cancelGlide();
      addTask(function () {
        if (wheelTarget === null) return false;
        wheelCurrent = lerp(wheelCurrent, wheelTarget, .11);
        if (Math.abs(wheelTarget - wheelCurrent) < .4) {
          wheelCurrent = wheelTarget; win.scrollTo(0, wheelCurrent);
          wheelTarget = null; return false;
        }
        win.scrollTo(0, wheelCurrent);
        return true;
      });
    }, { passive: false });
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
      on(win, ev, function () { wheelTarget = null; cancelGlide(); }, { passive: true });
    });
  }
  function initAnchors() {
    on(doc, 'click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = doc.getElementById(id.slice(1));
      if (!target) return;
      e.preventDefault();
      queueMeasure();
      var r = target.getBoundingClientRect();
      var offset = parseFloat(target.dataset.scrollOffset || docEl.dataset.scrollOffset || 84) || 0;
      scrollToY(r.top + (win.scrollY || 0) - offset, id);
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  }

  /* ── fast preloader: real-ready, floor 320 / ceiling 900ms ──────
     Adopts legacy #nkPreloader markup too (compat cap). Repeat visit
     in session: skipped entirely. Bar = scaleX via ticker.        */
  function initPreloader() {
    var pre = doc.querySelector('.m7-preloader,#nkPreloader');
    if (!pre) { emit('nk7:ready'); return; }
    var seen = false;
    try { seen = sessionStorage.getItem('nk7-seen') === '1' || sessionStorage.getItem('nk-preloaded') === '1'; } catch (e) {}
    var done = false, t0 = performance.now();
    function finish(instant) {
      if (done) return; done = true;
      try { sessionStorage.setItem('nk7-seen', '1'); sessionStorage.setItem('nk-preloaded', '1'); } catch (e) {}
      docEl.classList.add('m7-seen');
      if (instant || S.reduced || S.lite) { pre.remove(); emit('nk7:ready'); return; }
      pre.classList.add('is-done');
      setTimeout(function () { pre.remove(); }, 640);
      emit('nk7:ready');
    }
    if (seen || S.reduced) { finish(true); return; }
    var bar = pre.querySelector('.m7-preloader__bar i,#nkBar');
    var pct = pre.querySelector('#nkPct');
    if (bar && bar.tagName === 'SPAN') bar.style.transformOrigin = '0 50%';
    addTask(function () {
      if (done) return false;
      var t = clamp((performance.now() - t0) / 900, 0, 1);
      var p = expoOut(t) * .92; /* never fake 100 before ready */
      if (bar) { bar.style.width = '100%'; bar.style.transform = 'scaleX(' + p.toFixed(3) + ')'; }
      if (pct) pct.textContent = Math.round(p * 100);
      return !done;
    });
    var ready = Promise.race([
      (doc.fonts && doc.fonts.ready) ? doc.fonts.ready : Promise.resolve(),
      new Promise(function (r) { setTimeout(r, 600); })
    ]);
    var domReady = doc.readyState !== 'loading' ? Promise.resolve()
      : new Promise(function (r) { doc.addEventListener('DOMContentLoaded', r, { once: true }); });
    Promise.all([ready, domReady]).then(function () {
      var wait = Math.max(0, 320 - (performance.now() - t0));
      setTimeout(function () {
        if (bar) bar.style.transform = 'scaleX(1)';
        if (pct) pct.textContent = '100';
        setTimeout(finish, 90);
      }, wait);
    });
    setTimeout(finish, 900); /* hard ceiling — content wins over theatre */
    var skip = pre.querySelector('.m7-preloader__skip,#nkSkip');
    if (skip) on(skip, 'click', function () { finish(); });
    on(win, 'keydown', function (e) { if (e.key === 'Escape') finish(); });
  }

  /* ── page transitions: View Transitions native; wipe fallback ─── */
  function initPageTransitions() {
    if (S.mode !== 'full' || S.reduced) return;
    if ('onpagereveal' in win || CSS.supports('view-transition-name: root')) {
      /* @view-transition in CSS handles it — no JS interception, no delay */
      docEl.dataset.m7Vt = 'native'; return;
    }
    var wipe = doc.querySelector('.m7-wipe');
    if (!wipe) {
      wipe = doc.createElement('div');
      wipe.className = 'm7-wipe'; wipe.setAttribute('aria-hidden', 'true');
      wipe.innerHTML = '<i></i><i></i><i></i><span class="m7-wipe__mark">NK <em>SMILE</em></span>';
      doc.body.appendChild(wipe);
    }
    /* reveal on arrival (bfcache-safe) */
    wipe.classList.add('is-covering');
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      wipe.classList.remove('is-covering'); wipe.classList.add('is-revealing');
      setTimeout(function () { wipe.classList.remove('is-revealing'); }, 560);
    }); });
    var navigating = false;
    on(doc, 'click', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.hash) return; /* anchor */
      if (/^(tel:|mailto:|sms:|whatsapp:)/.test(a.getAttribute('href'))) return;
      e.preventDefault();
      if (navigating) return; navigating = true;
      wipe.classList.remove('is-revealing');
      requestAnimationFrame(function () { wipe.classList.add('is-covering'); });
      setTimeout(function () { location.href = url.href; }, 440);
      setTimeout(function () { navigating = false; wipe.classList.remove('is-covering'); }, 2400);
    });
    on(win, 'pageshow', function (e) {
      if (e.persisted) { navigating = false; wipe.classList.remove('is-covering', 'is-revealing'); }
    });
  }

  /* ── reveals + mask + image (IO, once, stagger auto-indexed) ──── */
  function settle(el) {
    el.addEventListener('transitionend', function h(e) {
      if (e.target !== el) return;
      el.classList.add('is-settled');
      el.removeEventListener('transitionend', h);
    });
    setTimeout(function () { el.classList.add('is-settled'); }, 2400); /* failsafe */
  }
  function initReveals(root) {
    var els = root.querySelectorAll(
      '[data-m7-reveal]:not([data-m7-init]),[data-reveal]:not([data-m7-init]),' +
      '[data-m7-mask]:not([data-m7-init]),.m7-img:not([data-m7-init])');
    if (!els.length) return;
    /* stagger: index within parent among reveal siblings, cap 8 */
    els.forEach(function (el) {
      el.dataset.m7Init = '1';
      if (el.style.getPropertyValue('--i')) return;
      var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) {
        return c.hasAttribute('data-m7-reveal') || c.hasAttribute('data-reveal') ||
               c.hasAttribute('data-m7-mask');
      });
      el.style.setProperty('--i', Math.min(sibs.indexOf(el), 8));
    });
    if (S.reduced || !('IntersectionObserver' in win)) {
      els.forEach(function (el) { el.classList.add('is-in', 'is-settled'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        settle(en.target);
        io.unobserve(en.target);
        emit('nk7:reveal', { el: en.target });
      });
    }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    S.observers.push(io);
    els.forEach(function (el) { io.observe(el); });
  }

  /* ── parallax (cached geometry; active only while near viewport) ── */
  function clearParallax() {
    parallaxEls.forEach(function (p) { p.el.style.removeProperty('--m7-py'); p.last = 0; });
  }
  function initParallax(root) {
    if (S.reduced || S.lite) return;
    var els = root.querySelectorAll('[data-m7-parallax]:not([data-m7-init]),[data-parallax]:not([data-m7-init])');
    if (!els.length || !('IntersectionObserver' in win)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var rec = parallaxEls.filter(function (p) { return p.el === en.target; })[0];
        if (rec) { rec.active = en.isIntersecting; if (en.isIntersecting) queueScroll(); }
      });
    }, { rootMargin: '18% 0px' });
    S.observers.push(io);
    els.forEach(function (el) {
      el.dataset.m7Init = '1';
      var speed = parseFloat(el.dataset.m7Parallax || el.dataset.parallax);
      parallaxEls.push({ el: el, speed: clamp(isNaN(speed) ? .08 : speed, -.22, .22),
                         top: 0, height: 0, active: false, last: 0 });
      io.observe(el);
    });
    queueMeasure();
  }

  /* ── marquee: velocity-reactive, seamless, pauses offscreen ─────
     Adopts .nk-marquee markup: clones track content once for loop. */
  function initMarquees(root) {
    root.querySelectorAll('.m7-marquee:not([data-m7-init]),.nk-marquee:not([data-m7-init])')
      .forEach(function (wrap) {
        wrap.dataset.m7Init = '1';
        var track = wrap.querySelector('.m7-marquee__track,.nk-marquee__track');
        if (!track) return;
        if (S.reduced) return; /* static, readable */
        if (!track.dataset.m7Cloned) {
          track.innerHTML += track.innerHTML;
          track.dataset.m7Cloned = '1';
          Array.prototype.forEach.call(track.children, function (c, i) {
            if (i >= track.children.length / 2) c.setAttribute('aria-hidden', 'true');
          });
        }
        var half = 0, x = 0, visible = false, hovered = false;
        var base = parseFloat(wrap.dataset.m7Speed) || 46; /* px/s */
        function measureHalf() { half = track.scrollWidth / 2; }
        measureHalf();
        on(win, 'resize', measureHalf, { passive: true });
        var io = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; });
        io.observe(wrap); S.observers.push(io);
        on(wrap, 'pointerenter', function () { hovered = true; }, { passive: true });
        on(wrap, 'pointerleave', function () { hovered = false; }, { passive: true });
        addTask(function (dt) {
          if (!visible || hovered || doc.hidden || !half) return true;
          var boost = S.lite ? 0 : clamp(Math.abs(S.velocity) * 1.6, 0, 130);
          x -= (base + boost) * (dt / 1000);
          if (-x >= half) x += half;
          track.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
          return true;
        });
      });
  }

  /* ── magnetic buttons (2D translate only; rect cached on enter) ── */
  function initMagnetic(root) {
    if (S.reduced || !S.fine) return;
    root.querySelectorAll('[data-m7-magnetic]:not([data-m7-init]),[data-magnetic]:not([data-m7-init])')
      .forEach(function (el) {
        el.dataset.m7Init = '1';
        var strength = clamp(parseFloat(el.dataset.m7Magnetic) || .32, 0, .6);
        var rect = null, tx = 0, ty = 0, x = 0, y = 0, stop = null;
        function tickMag() {
          x = lerp(x, tx, .16); y = lerp(y, ty, .16);
          el.style.setProperty('--m7-mx', x.toFixed(1) + 'px');
          el.style.setProperty('--m7-my', y.toFixed(1) + 'px');
          if (Math.abs(tx - x) < .1 && Math.abs(ty - y) < .1 && tx === 0 && ty === 0) {
            el.style.removeProperty('--m7-mx'); el.style.removeProperty('--m7-my');
            stop = null; return false;
          }
          return true;
        }
        function ensure() { if (!stop) stop = addTask(tickMag); }
        on(el, 'pointerenter', function () { rect = el.getBoundingClientRect(); }, { passive: true });
        on(el, 'pointermove', function (e) {
          if (!rect) rect = el.getBoundingClientRect();
          tx = clamp((e.clientX - (rect.left + rect.width / 2)) * strength, -14, 14);
          ty = clamp((e.clientY - (rect.top + rect.height / 2)) * strength, -10, 10);
          ensure();
        }, { passive: true });
        on(el, 'pointerleave', function () { tx = 0; ty = 0; rect = null; ensure(); }, { passive: true });
        on(el, 'blur', function () { tx = 0; ty = 0; ensure(); });
      });
  }

  /* ── cursor glow + ring (desktop; native cursor stays visible) ─── */
  function initCursor() {
    if (S.reduced || S.lite || !S.fine || doc.body.hasAttribute('data-no-cursor')) return;
    if (doc.querySelector('.m7-cursor-glow')) return;
    var glow = doc.createElement('div'); glow.className = 'm7-cursor-glow';
    glow.setAttribute('aria-hidden', 'true');
    var ring = doc.createElement('div'); ring.className = 'm7-cursor-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<span class="m7-cursor-ring__label"></span>';
    doc.body.appendChild(glow); doc.body.appendChild(ring);
    var label = ring.firstChild;
    var mx = -100, my = -100, gx = mx, gy = my, rx = mx, ry = my, scale = 1, tScale = 1, seen = false;
    on(win, 'pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!seen) { seen = true; gx = rx = mx; gy = ry = my;
        docEl.classList.add('m7-cursor-on'); }
    }, { passive: true });
    on(doc, 'mouseleave', function () { seen = false; docEl.classList.remove('m7-cursor-on'); });
    on(doc, 'pointerover', function (e) {
      var lab = e.target.closest && e.target.closest('[data-cursor-label]');
      var inter = e.target.closest && e.target.closest('a,button,[data-cursor],input,textarea,select,label');
      ring.classList.toggle('is-label', !!lab);
      ring.classList.toggle('is-hover', !!inter && !lab);
      if (lab) label.textContent = lab.getAttribute('data-cursor-label');
      tScale = lab ? 1.9 : inter ? 1.55 : 1;
    }, { passive: true });
    on(win, 'pointerdown', function () { tScale *= .82; }, { passive: true });
    addTask(function () {
      gx = lerp(gx, mx, .07); gy = lerp(gy, my, .07);      /* aura trails soft */
      rx = lerp(rx, mx, .22); ry = lerp(ry, my, .22);      /* ring tighter     */
      scale = lerp(scale, tScale, .18);
      glow.style.transform = 'translate(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px)';
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
      return true;
    });
  }

  /* ── counters: data-m7-count | data-count | data-counter (legacy
     markup today uses data-counter — Lane 04 expected data-count,
     so counters never ran; this adopts all three) ───────────────── */
  function formatCount(v, el) {
    var dec = parseInt(el.dataset.decimals || el.dataset.countDecimals || '0', 10);
    var text = dec ? v.toFixed(dec)
      : Math.round(v).toLocaleString(el.dataset.countLocale || 'en-IN');
    return (el.dataset.countPrefix || '') + text + (el.dataset.countSuffix || '');
  }
  function runCounter(el) {
    if (el.dataset.m7CountDone) return;
    el.dataset.m7CountDone = '1';
    var raw = el.dataset.m7Count || el.dataset.count || el.dataset.counter;
    var target = parseFloat(raw);
    var finalText = el.dataset.countFinal || el.textContent.trim();
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', finalText);
    if (S.reduced || isNaN(target)) { el.textContent = finalText; return; }
    var dur = S.lite ? 750 : (parseFloat(el.dataset.countDuration) || 1600);
    var start = 0;
    addTask(function (dt, now) {
      if (!start) start = now;
      var t = clamp((now - start) / dur, 0, 1);
      el.textContent = t >= 1 ? finalText : formatCount(target * expoOut(t), el);
      if (t >= 1) { emit('nk7:counter-done', { el: el, value: target }); return false; }
      return true;
    });
  }
  function initCounters(root) {
    var els = root.querySelectorAll(
      '[data-m7-count]:not([data-m7-init]),[data-count]:not([data-m7-init]),[data-counter]:not([data-m7-init])');
    if (!els.length) return;
    els.forEach(function (el) { el.dataset.m7Init = '1'; });
    if (S.reduced || !('IntersectionObserver' in win)) { els.forEach(runCounter); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCounter(en.target); io.unobserve(en.target); }
      });
    }, { threshold: .4 });
    S.observers.push(io);
    els.forEach(function (el) { io.observe(el); });
  }

  /* ── sticky dock/bar: in after preloader, hide on scroll-down,
     footer, form focus / keyboard; back on scroll-up ────────────── */
  var dockState = { shown: false, lastY: 0, footerNear: false, formFocus: false };
  function dockFrame(y) {
    if (!dockEl) return;
    var dy = y - dockState.lastY;
    if (Math.abs(dy) > 6) dockState.lastY = y;
    var hide = dockState.footerNear || dockState.formFocus ||
      (y > 520 && dy > 6);                       /* scrolling down deep */
    var show = !dockState.footerNear && !dockState.formFocus &&
      (y <= 520 || dy < -6);                      /* top zone / scroll up */
    if (hide && dockState.shown) { dockState.shown = false; dockEl.classList.add('is-hidden'); }
    else if (show && !dockState.shown && dockEl.classList.contains('is-in')) {
      dockState.shown = true; dockEl.classList.remove('is-hidden');
    }
  }
  function initDock() {
    dockEl = doc.querySelector('.m7-dock,#nkDock,.nk-dock,.nk8-mobilebar');
    if (!dockEl) return;
    doc.body.classList.add('m7-has-dock');
    var reveal = function () {
      setTimeout(function () {
        dockEl.classList.add('is-in'); dockState.shown = true;
      }, S.reduced ? 0 : 240);
    };
    if (doc.querySelector('.m7-preloader,#nkPreloader') &&
        !docEl.classList.contains('m7-seen')) {
      doc.addEventListener('nk7:ready', reveal, { once: true });
      setTimeout(reveal, 1400); /* failsafe */
    } else reveal();
    footerEl = doc.querySelector('footer');
    if (footerEl && 'IntersectionObserver' in win) {
      var io = new IntersectionObserver(function (en) {
        dockState.footerNear = en[0].isIntersecting; queueScroll();
      }, { rootMargin: '0px 0px -12% 0px' });
      io.observe(footerEl); S.observers.push(io);
    }
    on(doc, 'focusin', function (e) {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { dockState.formFocus = true; queueScroll(); }
    });
    on(doc, 'focusout', function () { dockState.formFocus = false; queueScroll(); });
  }

  /* ── scan / init / destroy ─────────────────────────────────────── */
  function scan(root) {
    root = root || doc;
    initCounters(root);                       /* both modes (legacy gap) */
    if (S.mode === 'full') {
      initReveals(root); initParallax(root); initMarquees(root);
      initMagnetic(root);
    }
    queueMeasure(); queueScroll();
  }
  function init() {
    if (S.inited) return;
    S.inited = true; S.destroyed = false;
    docEl.classList.add('m7-on');
    docEl.classList.toggle('m7-reduced', S.reduced);
    docEl.dataset.m7Mode = S.mode;
    var liteWhy = detectLite();
    if (liteWhy) setLite(true, liteWhy);
    docEl.classList.toggle('m7-native-smooth', S.lite || S.reduced);
    progressEls = Array.prototype.slice.call(
      doc.querySelectorAll('.m7-progress,[data-m7-progress]'));
    if (S.mode === 'full' && !progressEls.length && !doc.body.hasAttribute('data-no-progress')) {
      var bar = doc.createElement('div');
      bar.className = 'm7-progress'; bar.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(bar); progressEls = [bar];
    }
    initPreloader();
    initDock();
    if (S.mode === 'full') {
      initPageTransitions(); initAnchors(); initWheel(); initCursor();
    }
    scan(doc);
    /* live preference changes — no reload needed */
    var onMq = function () {
      S.reduced = mqReduced.matches; S.fine = mqFine.matches;
      docEl.classList.toggle('m7-reduced', S.reduced);
      if (S.reduced) {
        cancelGlide(); clearParallax();
        doc.querySelectorAll('[data-m7-reveal],[data-reveal],[data-m7-mask],.m7-img')
          .forEach(function (el) { el.classList.add('is-in', 'is-settled'); });
        doc.querySelectorAll('[data-m7-count],[data-count],[data-counter]').forEach(runCounter);
      }
      queueMeasure(); queueScroll();
    };
    if (mqReduced.addEventListener) { mqReduced.addEventListener('change', onMq); mqFine.addEventListener('change', onMq); }
    S.cleanups.push(function () {
      if (mqReduced.removeEventListener) { mqReduced.removeEventListener('change', onMq); mqFine.removeEventListener('change', onMq); }
    });
  }
  function destroy() {
    cancelGlide(); tasks.clear();
    if (rafId) cancelAnimationFrame(rafId); rafId = 0;
    S.cleanups.forEach(function (f) { f(); }); S.cleanups = [];
    S.observers.forEach(function (io) { io.disconnect(); }); S.observers = [];
    clearParallax(); parallaxEls = [];
    doc.querySelectorAll('[data-m7-init]').forEach(function (el) {
      el.removeAttribute('data-m7-init');
      el.classList.remove('is-in', 'is-settled');
      el.style.removeProperty('--m7-mx'); el.style.removeProperty('--m7-my');
    });
    doc.querySelectorAll('.m7-cursor-glow,.m7-cursor-ring,.m7-progress,.m7-wipe')
      .forEach(function (el) { el.remove(); });
    docEl.classList.remove('m7-on', 'm7-lite', 'm7-reduced', 'm7-cursor-on', 'm7-native-smooth');
    S.inited = false; S.destroyed = true;
  }

  win.NKMotion7 = {
    version: '1.0.0', mode: S.mode,
    init: init, refresh: function (root) { S.inited ? scan(root || doc) : init(); },
    destroy: destroy,
    setLite: function (v) { setLite(!!v, 'manual'); },
    scrollTo: function (dest) {
      if (typeof dest === 'number') { scrollToY(dest); return; }
      var el = typeof dest === 'string' ? doc.querySelector(dest) : dest;
      if (el) scrollToY(el.getBoundingClientRect().top + (win.scrollY || 0) - 84);
    },
    get lite() { return S.lite; },
    get reduced() { return S.reduced; }
  };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ════════════════════════════════════════════════════════════════════
   LANE 44/50 — JS INTEGRATOR (appended to lane05-micro.js; build.py
   concatenates lane02+lane03+lane04+lane05 → assets/site.js, so this
   is how Lane07 motion + Lane08 nav + filters + a11y ship without
   editing build.py). Everything feature-detects: pages/markup without
   a feature are untouched, old (.nk-*) and new (.nk8-*) nav both work.
   NO 3D anywhere. Hours: Mon–Sat 10–1 & 5:30–10 PM, Sun 10–1 (IST).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__nk44) return; window.__nk44 = 1;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Lane08 nk8 nav (status pill / mega / drawer / aria-current) ──
     Skipped if the inline nk8 script in the nav markup already ran
     (same window.__nk8 guard), so the drawer is never double-driven. */
  if (!window.__nk8 && ($('#nk8-header') || $('#nk8-drawer'))) {
    window.__nk8 = 1;
    var SESS = {0:[[600,780]],1:[[600,780],[1050,1320]],2:[[600,780],[1050,1320]],
                3:[[600,780],[1050,1320]],4:[[600,780],[1050,1320]],
                5:[[600,780],[1050,1320]],6:[[600,780],[1050,1320]]};
    var fmt8 = function (m) { var h = Math.floor(m / 60), mm = m % 60,
      ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
      return h + (mm ? ':' + (mm < 10 ? '0' : '') + mm : '') + ' ' + ap; };
    var status8 = function () {
      var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata',
        weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date()), g = function (t) {
        return parts.filter(function (p) { return p.type === t; })[0].value; },
        day = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(g('weekday')),
        now = (+g('hour') % 24) * 60 + (+g('minute')), today = SESS[day], i, s;
      for (i = 0; i < today.length; i++) { s = today[i];
        if (now >= s[0] && now < s[1]) return { state: 'open', text: 'Open now · closes ' + fmt8(s[1]) };
        if (now < s[0]) return { state: (s[0] - now <= 60 ? 'soon' : 'closed'),
          text: 'Opens today ' + fmt8(s[0]) }; }
      var nd = (day + 1) % 7;
      return { state: 'closed', text: 'Opens ' +
        ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][nd] +
        ' ' + fmt8(SESS[nd][0][0]) };
    };
    var paint8 = function () { var st = status8();
      $$('[data-nk8-status]').forEach(function (el) {
        el.setAttribute('data-state', st.state);
        var t = $('[data-nk8-status-text]', el); if (t) t.textContent = st.text; });
      var mb = $('.nk8-mobilebar [data-nk8-status-text]');
      if (mb) mb.textContent = st.text; };
    paint8(); setInterval(paint8, 60000);

    var header8 = $('#nk8-header'), bar8 = $('#nk8-progress-bar'), tick8 = false;
    var onScroll8 = function () { if (tick8) return; tick8 = true;
      requestAnimationFrame(function () {
        var y = window.scrollY || 0,
            h = document.documentElement.scrollHeight - innerHeight;
        if (header8) header8.classList.toggle('is-scrolled', y > 24);
        if (bar8) bar8.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
        tick8 = false; }); };
    addEventListener('scroll', onScroll8, { passive: true }); onScroll8();

    var mega8 = $('#nk8-mega');
    if (mega8) { var btn8 = $('.nk8-mega__btn', mega8);
      if (btn8) {
        btn8.addEventListener('click', function () {
          var open = mega8.classList.toggle('is-open');
          btn8.setAttribute('aria-expanded', String(open)); });
        mega8.addEventListener('mouseleave', function () {
          mega8.classList.remove('is-open'); btn8.setAttribute('aria-expanded', 'false'); });
        document.addEventListener('click', function (e) {
          if (!mega8.contains(e.target)) { mega8.classList.remove('is-open');
            btn8.setAttribute('aria-expanded', 'false'); } });
      } }

    var burger8 = $('#nk8-burger'), drawer8 = $('#nk8-drawer'),
        scrim8 = $('#nk8-scrim'), close8 = $('#nk8-drawer-close');
    var setDrawer8 = function (open) {
      if (!drawer8) return;
      drawer8.classList.toggle('is-open', open);
      drawer8.setAttribute('aria-hidden', String(!open));
      if (open) drawer8.removeAttribute('inert'); else drawer8.setAttribute('inert', '');
      if (scrim8) { scrim8.hidden = !open;
        requestAnimationFrame(function () { scrim8.classList.toggle('is-on', open); }); }
      if (burger8) { burger8.setAttribute('aria-expanded', String(open));
        burger8.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); }
      document.body.classList.toggle('nk8-locked', open);
      document.body.classList.toggle('nk-locked', open);
      if (open && close8) close8.focus();
      else if (!open && burger8) burger8.focus();
    };
    if (burger8 && drawer8) burger8.addEventListener('click', function () {
      setDrawer8(!drawer8.classList.contains('is-open')); });
    if (close8) close8.addEventListener('click', function () { setDrawer8(false); });
    if (scrim8) scrim8.addEventListener('click', function () { setDrawer8(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (drawer8 && drawer8.classList.contains('is-open')) setDrawer8(false);
      if (mega8) { mega8.classList.remove('is-open');
        var b = $('.nk8-mega__btn', mega8);
        if (b) b.setAttribute('aria-expanded', 'false'); } });
    if (drawer8) $$('a', drawer8).forEach(function (a) {
      a.addEventListener('click', function () { setDrawer8(false); }); });
  }
  $$('[data-nk8-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear(); });

  /* ── aria-current for BOTH nav markups ── */
  (function () {
    var path = location.pathname.replace(/\/$/, '/index.html');
    $$('.nk8-nav__link[href],.nk8-drawer__nav > a[href],.nk8-mega__col a[href],' +
       '.nk-nav__link[href],.nk-drawer__nav a[href],.nk-mega__col a[href]')
      .forEach(function (a) {
        try {
          if (new URL(a.href).pathname === path) a.setAttribute('aria-current', 'page');
          else if (a.getAttribute('aria-current') === 'page') a.removeAttribute('aria-current');
        } catch (e) {}
      });
  })();

  /* ── A11Y: skip link → main focus (creates link only if markup lacks
     one; visually hidden until focused so design is untouched) ── */
  (function () {
    var main = $('main');
    if (!main) return;
    if (!main.id) main.id = 'main';
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    var skip = $('a.nk-skip[href="#main"], a[href="#main"]');
    if (!skip) {
      skip = document.createElement('a');
      skip.className = 'nk-skip'; skip.href = '#main';
      skip.textContent = 'Skip to main content';
      skip.style.cssText = 'position:absolute;left:-9999px;top:0;z-index:200;' +
        'background:#071418;color:#fff;padding:12px 18px;border-radius:0 0 12px 0;font-weight:700';
      skip.addEventListener('focus', function () { skip.style.left = '0'; });
      skip.addEventListener('blur', function () { skip.style.left = '-9999px'; });
      document.body.insertBefore(skip, document.body.firstChild);
    }
    skip.addEventListener('click', function (e) {
      e.preventDefault();
      main.focus({ preventScroll: true });
      main.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', '#main');
    });
  })();

  /* ── A11Y: drawer/search focus trap + background inert ──
     Works whichever engine owns the overlay (old nk / nk8 / search):
     watches class/hidden changes, traps Tab, inerts the background. */
  (function () {
    var overlays = [
      { el: $('#nkDrawer'), open: function (el) { return el.classList.contains('is-open'); } },
      { el: $('#nk8-drawer'), open: function (el) { return el.classList.contains('is-open'); } },
      { el: $('#nkSearch'), open: function (el) { return !el.hidden; } }
    ].filter(function (o) { return o.el; });
    if (!overlays.length) return;
    var bgOf = function (container) {
      return $$('header, main, footer, #nkDock, .nk-dock, .nk8-mobilebar')
        .filter(function (el) { return !container.contains(el) && el !== container; });
    };
    var sync = function () {
      var openOne = null;
      overlays.forEach(function (o) { if (o.open(o.el)) openOne = o.el; });
      overlays.forEach(function (o) {
        if (o.el !== openOne && /drawer/i.test(o.el.id) && !o.open(o.el))
          o.el.setAttribute('inert', '');       /* closed drawer: unfocusable */
        if (o.el === openOne) o.el.removeAttribute('inert');
      });
      $$('header, main, footer, #nkDock, .nk-dock, .nk8-mobilebar').forEach(function (el) {
        if (openOne && !openOne.contains(el)) el.setAttribute('inert', '');
        else el.removeAttribute('inert');
      });
      return openOne;
    };
    var mo = new MutationObserver(sync);
    overlays.forEach(function (o) {
      mo.observe(o.el, { attributes: true, attributeFilter: ['class', 'hidden'] });
    });
    sync();
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var openOne = null;
      overlays.forEach(function (o) { if (o.open(o.el)) openOne = o.el; });
      if (!openOne) return;
      var f = $$('a[href],button:not([disabled]),input:not([disabled]),' +
                 'select,textarea,[tabindex]:not([tabindex="-1"])', openOne)
        .filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !openOne.contains(document.activeElement))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !openOne.contains(document.activeElement))) {
        e.preventDefault(); first.focus();
      }
    }, true);
  })();

  /* ── FAQ: aria-expanded sync (fixes build.py accordion reset bug —
     closing other items must reset their buttons) + id/controls ── */
  (function () {
    var items = $$('.faq-item');
    if (!items.length) return;
    items.forEach(function (item, i) {
      var btn = $('.faq-q', item), panel = $('.faq-a', item);
      if (!btn) return;
      if (!btn.id) btn.id = 'faq-q' + (i + 1);
      if (panel) {
        if (!panel.id) panel.id = 'faq-a' + (i + 1);
        btn.setAttribute('aria-controls', panel.id);
        panel.setAttribute('role', 'region');
        panel.setAttribute('aria-labelledby', btn.id);
      }
      btn.setAttribute('aria-expanded', String(item.classList.contains('open')));
    });
    var syncFaq = function () {
      items.forEach(function (item) {
        var btn = $('.faq-q', item);
        if (btn) btn.setAttribute('aria-expanded', String(item.classList.contains('open')));
      });
    };
    var mo = new MutationObserver(syncFaq);
    items.forEach(function (item) {
      mo.observe(item, { attributes: true, attributeFilter: ['class'] }); });
  })();

  /* ── FAQ search + category filter (Lane26; feature-detected) ── */
  (function () {
    var input = document.getElementById('faqSearch');
    var chips = $$('.faq-chip');
    var items = $$('.faq-item');
    if (!items.length || (!input && !chips.length)) return;
    var cats = $$('.faq-cat'), count = document.getElementById('faqCount'),
        empty = document.getElementById('faqEmpty'),
        clear = document.getElementById('faqClear');
    var filter = 'all', timer = null;
    items.forEach(function (it) {
      it._hay = (it.textContent + ' ' + (it.getAttribute('data-search') || '')).toLowerCase();
    });
    function apply() {
      var q = input ? input.value.trim().toLowerCase() : '';
      var words = q.split(/\s+/).filter(Boolean), shown = 0;
      items.forEach(function (it) {
        var ok = (filter === 'all' || it.getAttribute('data-cat') === filter) &&
                 words.every(function (w) { return it._hay.indexOf(w) > -1; });
        it.hidden = !ok; if (ok) shown++;
      });
      cats.forEach(function (c) {
        c.hidden = !$$('.faq-item', c).some(function (i) { return !i.hidden; }); });
      if (count) count.textContent = 'Showing ' + shown + ' of ' + items.length + ' answers';
      if (empty) empty.hidden = shown !== 0;
      if (clear) clear.hidden = !q;
      if (shown === 1 && q) {
        var only = items.filter(function (i) { return !i.hidden; })[0];
        if (only && !only.classList.contains('open')) {
          var b = $('.faq-q', only); if (b) b.click(); }
      }
    }
    chips.forEach(function (ch) {
      ch.addEventListener('click', function () {
        filter = ch.getAttribute('data-filter') || 'all';
        chips.forEach(function (c) { var on = c === ch;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', String(on)); });
        apply();
      });
    });
    if (input) {
      input.addEventListener('input', function () {
        clearTimeout(timer); timer = setTimeout(apply, 120); });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { input.value = ''; apply(); } });
    }
    if (clear) clear.addEventListener('click', function () {
      if (input) { input.value = ''; input.focus(); } apply(); });
    $$('[data-faq-expand],[data-faq-collapse]').forEach(function (b) {
      b.addEventListener('click', function () {
        var expand = b.hasAttribute('data-faq-expand');
        items.forEach(function (it) {
          if (it.hidden) return;
          it.classList.toggle('open', expand);
          var q = $('.faq-q', it);
          if (q) q.setAttribute('aria-expanded', String(expand));
        });
      });
    });
    if (location.hash && location.hash.indexOf('#q-') === 0) {
      var target = document.getElementById(location.hash.slice(1));
      if (target && target.classList.contains('faq-item') &&
          !target.classList.contains('open')) {
        var qb = $('.faq-q', target); if (qb) qb.click();
        target.scrollIntoView({ block: 'start' });
      }
    }
    apply();
  })();

  /* ── Treatments filter (Lane11; feature-detected) ── */
  (function () {
    var grid = document.getElementById('txGrid');
    var chips = $$('.tx-chip');
    if (!chips.length) return;
    var cards = grid ? $$('.tx-card', grid) : $$('.tx-card');
    if (!cards.length) return;
    var count = $('.tx-count');
    function apply(f, updateHash) {
      var shown = 0;
      cards.forEach(function (c, i) {
        var match = f === 'all' ||
          (c.getAttribute('data-cats') || '').split(/\s+/).indexOf(f) > -1;
        if (match) { shown++; c.hidden = false;
          if (!reduced) { c.classList.add('is-hiding');
            requestAnimationFrame(function () {
              setTimeout(function () { c.classList.remove('is-hiding'); }, 40 * i); }); }
        } else if (reduced || c.hidden) { c.hidden = true; }
        else { c.classList.add('is-hiding');
          setTimeout(function () { c.hidden = true; c.classList.remove('is-hiding'); }, 180); }
      });
      chips.forEach(function (ch) { var on = ch.getAttribute('data-filter') === f;
        ch.classList.toggle('is-active', on);
        ch.setAttribute('aria-pressed', String(on)); });
      if (count) count.textContent = 'Showing ' + shown + ' of ' + cards.length + ' treatments';
      if (updateHash) history.replaceState(null, '',
        f === 'all' ? location.pathname : '#filter=' + f);
    }
    chips.forEach(function (ch) {
      ch.addEventListener('click', function (e) {
        e.preventDefault(); apply(ch.getAttribute('data-filter') || 'all', true); });
    });
    var m = location.hash.match(/filter=(\w+)/);
    if (m && chips.some(function (c) { return c.getAttribute('data-filter') === m[1]; }))
      apply(m[1], false);
  })();

  /* ── Guides filter (Lane28; feature-detected, scoped to guide cards) ── */
  (function () {
    var chips = $$('.nk-gd-chip');
    if (!chips.length) return;
    var cards = $$('.nk-gd-card[data-cat]');
    var rows = $$('.nk-gd-row[data-cat], .nk-gd-index [data-cat]');
    var items = cards.concat(rows);
    if (!items.length) return;
    var count = $('.nk-gd-count');
    function apply(f) {
      items.forEach(function (el) {
        var show = f === 'all' || el.getAttribute('data-cat') === f;
        if (show) { el.classList.remove('is-hidden');
          requestAnimationFrame(function () { el.classList.remove('is-fading'); }); }
        else if (reduced) { el.classList.add('is-hidden'); }
        else { el.classList.add('is-fading');
          setTimeout(function () { el.classList.add('is-hidden'); }, 180); }
      });
      var n = cards.filter(function (e) {
        return f === 'all' || e.getAttribute('data-cat') === f; }).length;
      if (count) count.textContent = 'Showing ' + n + ' of ' + cards.length;
      chips.forEach(function (c) { var on = c.getAttribute('data-filter') === f;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on)); });
    }
    chips.forEach(function (c) {
      c.addEventListener('click', function (e) {
        e.preventDefault();
        var f = c.getAttribute('data-filter') || 'all';
        history.replaceState(null, '', f === 'all' ? '#guides' : '#' + f);
        apply(f);
      });
    });
    var h = location.hash.replace('#', '');
    if (chips.some(function (c) { return c.getAttribute('data-filter') === h; })) apply(h);
  })();
})();

;document.querySelectorAll(".faq-q").forEach(b=>b.addEventListener("click",()=>{const i=b.parentElement,o=i.classList.contains("open");document.querySelectorAll(".faq-item.open").forEach(x=>x.classList.remove("open"));if(!o)i.classList.add("open");b.setAttribute("aria-expanded",String(!o))}));
