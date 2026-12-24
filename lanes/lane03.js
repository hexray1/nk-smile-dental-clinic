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
