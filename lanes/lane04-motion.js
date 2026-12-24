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
