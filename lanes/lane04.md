# Lane 04/12 — Smooth Scroll / Choreography · NK Smile 2030

**Deliverables:** `lane04-motion.css` (363 lines) + `lane04-motion.js` (653 lines) · vanilla, zero dependencies, no build step.
**Feel:** buttery expo.out everywhere — `cubic-bezier(.16,1,.3,1)` — transform/opacity only, one shared rAF ticker, 60fps budget.

## Integration (coordinator, 3 steps)

```html
<head>
  <link rel="stylesheet" href="lane04-motion.css">
  <!-- optional but recommended: kills first-paint flash, self-heals if JS fails -->
  <script>(function(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    document.documentElement.dataset.motion='on';
    setTimeout(function(){if(!window.NKMotion)document.documentElement.removeAttribute('data-motion')},2500)})()</script>
</head>
<body>
  <div class="scroll-progress" aria-hidden="true"></div>
  <nav class="hud" data-hud aria-label="Sections"></nav>
  …page…
  <script src="lane04-motion.js" defer></script>
</body>
```

Remap two tokens to brand: `--motion-accent` (progress/HUD/ring/bars) and `--motion-ink` (defaults `currentColor`).
Z-index: HUD `1100`, progress `1200` — keep header/modals above `1200` or tell Lane 4.

**Golden rules**
1. Markup always holds the **final state** (counter text = final number, `--bar`/`--ring-p` inline = final). No JS, JS error, reduced-motion, SEO, screen reader ⇒ correct page.
2. Reveal goes on the **wrapper**, parallax on the **inner** element — never both transforms on one node.
3. After injecting DOM dynamically (tabs, modal content): `NKMotion.refresh(containerEl)`.

## API — attributes & classes

### Reveal / mask / stagger
```html
<div data-reveal>…</div>                       <!-- up (default) -->
<div data-reveal="fade|left|right|scale">…</div>
<div data-reveal data-delay="200">…</div>       <!-- one-off delay, ms -->
<div data-reveal data-reveal-repeat>…</div>     <!-- re-arms on exit -->
<div data-stagger="90">                        <!-- direct children stagger 90ms apart -->
  <article data-reveal data-lift>…</article>   <!-- data-lift: hover raise after settle -->
  <article data-reveal data-lift>…</article>
</div>

<h1>
  <span class="mask" data-mask data-intro><span class="mask__line">Smile,</span></span>
  <span class="mask" data-mask data-intro><span class="mask__line">engineered.</span></span>
</h1>
```
- `data-intro` = fire on load (hero), pair it with `data-reveal` or `data-mask`. Without it, IntersectionObserver fires at 12% visible.
- Mask = one `.mask` per line, transform-only (no clip-path/filter). Descender-safe padding built in.
- JS adds `.is-in`, then `.is-settled` after the transition (drops `will-change` layers).

### Image reveal + parallax
```html
<figure class="media" data-reveal="img">
  <img data-parallax="0.10" src="…" alt="…">   <!-- speed −0.3…0.3, default 0.1 -->
</figure>
<div data-parallax="-0.06">floating badge</div> <!-- generic parallax, own wrapper -->
```
Image settles `scale(1.22)→1.12`; the spare 12% is parallax headroom so edges never show. Parallax only computes for elements near the viewport (IO-gated set).

### Counters / rating ring / review bars
```html
<span data-count="1164" data-count-format="comma">1,164</span>
<span data-count="4.9" data-count-decimals="1">4.9</span>
<span data-count="15" data-count-suffix="+">15+</span>
<!-- optional: data-count-prefix, data-count-duration="1800", data-count-locale="en-IN" (default) -->

<div class="ring" data-ring="4.9" data-ring-max="5" style="--ring-p:.98">
  <svg viewBox="0 0 120 120" aria-hidden="true">
    <circle class="ring__track" cx="60" cy="60" r="54" pathLength="100"/>
    <circle class="ring__value" cx="60" cy="60" r="54" pathLength="100"/>
  </svg>
  <span class="ring__label" data-count="4.9" data-count-decimals="1">4.9</span>
</div>

<div data-stagger="110">
  <div class="bar" data-bar style="--bar:.92"><span class="bar__fill"></span></div>
  <div class="bar" data-bar style="--bar:.06"><span class="bar__fill"></span></div>
</div>
```
Counters count 0→value expo.out, restore the **exact** markup text at the end, set `aria-label` to the final value. Ring sweeps in sync with its centre counter (1600ms). Bars are `scaleX` only — never width.

### Horizontal treatments rail
```html
<section data-rail-pin>
  <div class="rail-pin__sticky">
    <h2>Treatments</h2>
    <div class="rail" data-rail tabindex="0" aria-label="Treatments">
      <div class="rail__track"> …cards (any width)… </div>
    </div>
    <div class="rail-progress"><span data-rail-progress></span></div>
    <button data-rail-prev aria-label="Previous treatments">←</button>
    <button data-rail-next aria-label="Next treatments">→</button>
  </div>
</section>
```
Two modes, automatic:
- **Native (default):** overflow-x + scroll-snap + platform momentum. Touch, lite, small screens, no-JS. Mouse drag-to-scroll with momentum + click-suppression; buttons page by one card; progress thumb tracks.
- **Pinned cinematic (opt-in via `data-rail-pin`):** only when desktop ≥1024px + fine pointer + full motion + track actually overflows. Sticky 100svh viewport, vertical scroll scrubs track `translateX`. Buttons scroll the page by one card. Resize/lite/reduced ⇒ cleanly back to native.
- Multiple rails: give buttons `data-rail-target="#railId"`. One `[data-rail-progress]` per rail section.
- Drop `data-rail-pin` if the coordinator prefers native everywhere — everything else still works.

### HUD section rail + progress + anchors
```html
<section id="treatments" data-section data-section-label="Treatments">…</section>
```
JS auto-builds HUD dots+labels from every `[data-section][id]` (≥2 needed), highlights the section crossing viewport centre, click glides there. Desktop ≥1024px only; hidden in lite. Or hand-write `<a class="hud__link" href="#id"><span class="hud__label">…</span><span class="hud__dot"></span></a>` inside `[data-hud]` and JS adopts them.
Anchors anywhere glide automatically; sticky-header offset via `data-scroll-offset="84"` on `<html>` or the target section. Opt out per link: `data-native-anchor`. Nested scrollers (modal/dropdown) opt out with `data-native-scroll`; scroll-locked modals (`overflow:hidden` on body/html or `data-scroll-lock="true"` on `<html>`) are auto-detected.

### JS API
```js
NKMotion.scrollTo('#reviews' | element | 1200)  // glide (native smooth in lite, instant if reduced)
NKMotion.refresh(rootEl?)                        // re-scan after dynamic DOM
NKMotion.setLite(true|false)                     // manual lite override
NKMotion.lite / NKMotion.reduced                 // live flags
NKMotion.destroy()                               // full teardown, restores final states
// events (bubbling): nk:reveal · nk:counter-done {value} · nk:section {id} · nk:lite {lite, reason}
```

## Smooth-scroll engine — what is / isn't hijacked
- **Wheel only** (mouse + trackpad), frame-rate-independent damping λ=6.3 (≈ lerp 0.10 @60fps, identical feel at 120Hz). Delta normalised across line/page modes, clamped per event.
- **Touch = 100% native.** Keyboard, scrollbar drag, pinch-zoom (`ctrl+wheel`), horizontal wheel, nested scrollers, modals, find-in-page: untouched — any native input cancels the glide and re-syncs instantly.
- Scroll/resize listeners are passive and only *schedule* one rAF frame; that frame does a single read/write pass (progress + visible parallax + pin). The ticker runs **only while work exists** — zero idle cost.

## Lite mode (mid-tier Android)
Auto-on when: save-data, 2G, or score ≥3 from {RAM ≤4GB (+2), cores ≤4, small coarse-pointer screen, 3G}. Plus an **FPS watchdog**: sustained median frame >26ms while animating (after 1.2s grace) drops to lite live. Force: `<html data-motion-lite="true|false">`, `?lite=1`, `window.NK_MOTION_LITE`, `NKMotion.setLite()`. Disable watchdog: `data-motion-no-auto-lite="true"`.
Lite = native scroll (smooth anchors), no parallax/pin/HUD, short opacity-led reveals, faster counters, no `will-change` layers, `.glass` backdrop-blur stripped (coordinator: add class `glass` to glass surfaces to opt in).

## Reduced motion & accessibility
`prefers-reduced-motion` ⇒ `data-motion="reduced"`, everything final-state instantly (CSS block enforces even if JS state lags), native scroll, live OS-setting changes honoured. HUD links are real anchors with `aria-current`; rail is keyboard-focusable with visible focus ring; anchor jumps move focus (`preventScroll`) to the section; counters expose final value via `aria-label`.

## Tuning tokens (CSS `:root`)
`--ease-expo` · `--dur-reveal/mask/img/bar/ring` · `--reveal-y/x` travel · `--stagger-step` · `--hud-size` · `--progress-h` · `--motion-accent/ink`. Change tokens, not keyframes — there are none; all motion is transitions + rAF writes.

## Verified (Lane 4 QA)
- `node --check` clean; CSS brace-balanced; transition audit: **transform/opacity only** (sole exception: ring `stroke-dashoffset`, one small SVG).
- jsdom functional suite **31/31 pass**: init, HUD build, intro, stagger indices, reveal/bar IO, counter exact-final + aria, ring sweep, wheel glide lands exact, ctrl/horizontal wheel untouched, anchor glide + hash, lite wheel-native, parallax `--py`, progress scaleX, destroy restore, reduced-motion final states.
- Not yet verified on a real device/browser (coordinator: check hero mask + pinned rail on Sir's phone + one desktop pass; pin must never activate on touch).

## Known limits / coordinator notes
- Pinned rail needs the exact `.rail-pin__sticky` wrapper markup; without `data-rail-pin` the rail is native-only (safe default).
- Counter text shows final value until JS runs (by design — no-JS correctness); with `defer` the swap to counting is pre-paint in practice.
- One progress element class `.scroll-progress` (or `[data-scroll-progress]`, multiple allowed).
- Don't put `data-reveal` on elements that also need a permanent CSS transform (centred absolute badges) — wrap them instead.
