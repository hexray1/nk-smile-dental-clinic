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
