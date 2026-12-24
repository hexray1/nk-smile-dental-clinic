# Lane 01/12 — Art Direction 2030
## NK Smile and Profile Dental Clinic & Orthodontic Center, Triplicane, Chennai

**Standard (Sir-locked):** real $100M best-looking · 2030 design, everything max · universal multi-page · cinematic futuristic · professional licence-grade · no generator/template look · no gradient flood · PERFECT FIT all devices · maximum animation smoothness. Direct build, no re-research.

**Companion file:** `tokens.css` (same folder) — every value below is implemented there as CSS custom properties. Lanes 2–12 consume tokens, never hard-code.

---

## 1. Identity concept — "Triplicane Pearl"

One line: **a pearl-lit coastal clinic rendered like a 2030 spatial interface** — warm ivory surfaces, deep sea-black ink, one disciplined marina-teal accent, brass hairlines as jewellery. Chennai is in the palette (Marina coast teal, pearl, obsidian depth), not in clip-art. Explicitly **not** Indurkar violet, not generic dental blue-and-white, not purple-gradient SaaS.

Three pillars, mapped to real review themes (painless/gentle · clear explanations · kind doctor · hygienic · affordable):

| Pillar | Visual expression |
|---|---|
| **Gentle / painless** | Soft pearl fields, generous whitespace, slow expo-eased motion, rounded 24–32px radii, no harsh contrast blocks |
| **Clear / honest** | Editorial type hierarchy, mono HUD data labels (real numbers only: 5.0★, 308 reviews, since 2005), hairline rules, no fake badges |
| **2030 spatial** | Glass HUD chips over photography, kinetic display type, preloader, page transitions, subtle parallax (≤48px), 3D-feel hero depth via layered glass + light, not gimmick WebGL everywhere |

Trust anchors shown as design elements, real data only: **5.0★ · 308 reviews (303 five-star) · since 2005 · Triplicane High Road · Mon–Sat 10–1 & 5:30–9, Sun 10–1 · call-first 098408 62273** (WhatsApp unverified — never a WhatsApp CTA; call is the primary action everywhere).

## 2. Colour — restraint system

- **Pearl** `#FCFBF7 / #F7F4EC / #EFE9DC` — light surfaces. Never pure white page bg; white only for raised cards.
- **Obsidian ink** `#071418 → #12303A` — text + dark cinematic sections (hero, reviews band, footer). Warm sea-black, not neutral grey-black.
- **Marina Teal** `#0A7478` primary, `#075E63` hover, `#0E8C8F` focus — **the single accent**: CTAs, links, active states, key numerals. If teal covers >10% of a viewport, it's wrong.
- **Brass** `#B8933F` — micro-accent only: star ratings, hairline rules under eyebrows, "since 2005" numeral. ≤2% of surface. Brass + teal never adjacent as fills.
- **Banned:** gradient floods (one permitted exception: a single soft radial pearl→teal-50 glow behind hero type, ≤8% opacity feel), rainbow service-card colours, stock "dental blue", drop-shadow soup.
- Contrast: ink on pearl 15.9:1; teal-700 on pearl 6.4:1 (AA text); white on teal-600 5.6:1 (AA). All body text AA minimum, display AAA where possible.

## 3. Typography — editorial display + grotesque

- **Display: Fraunces** (variable, optical size + soft/wonk axes restrained: `opsz` auto, `SOFT` 0–30, `WONK` 0). Editorial, licence-grade, warm — matches "kind doctor" without being soft-silly. Headlines sentence-case, tight leading (0.98–1.12), −0.02em tracking. Italic Fraunces for one emphasised word per headline (e.g. *gentle*, *smile*) — signature move, never whole lines.
- **Body/UI: Inter Tight** — modern grotesque, tight apertures, reads 2030. Body 16→18px fluid, 1.65 leading, measure capped 68ch.
- **Tamil: Noto Sans Tamil** in every stack; the Tamil clinic name (நிக் ஸ்மைல் அண்ட் ப்ரோஃபைல் டெண்ட்டா கிளினிக் & ஆர்த்தோடோன்டிக் சென்டர்) appears in header lockup + footer + contact page at caption/HUD size — identity, not decoration. Tamil line-height +0.15 vs Latin.
- **HUD mono: IBM Plex Mono**, 11px, 0.18em tracking, uppercase — eyebrows, ratings, hours, coordinates-style labels ("TRIPLICANE · CHENNAI 600005", "EST. 2005", "5.0 / 308 REVIEWS"). This is the futuristic layer; keep it factual.
- Fluid scale via `clamp()` (hero 44→104px, h1 32→56, h2 26→40 — full scale in tokens.css). No breakpoint font jumps; type breathes continuously 360→1920.

## 4. HUD / spatial glass system

- **Glass chips** float over hero photography and dark bands: `rgba(11,30,36,.42)` + `blur(18px) saturate(1.25)` + 1px `rgba(247,244,236,.22)` border + inset top highlight. Content: live-status style real data — "Open today · 10 AM–1 PM / 5:30–9 PM" (computed from real hours), "5.0★ · 308 Google reviews", "Since 2005". One glass layer deep, never glass-on-glass.
- **Light glass** (`rgba(252,251,247,.72)`) for sticky header on scroll + mobile call bar.
- **HUD frame details:** corner ticks / hairline brackets on hero media, thin progress hairline on scroll, section index numerals ("01 — Treatments") in mono brass. Subtle, licence-grade — HUD as typography, not sci-fi cosplay.
- **Cards:** white raised, 24px radius, hairline pearl border, soft two-layer shadow; hover lift −4px + shadow deepen (320ms expo). Treatment cards: numeral + name + one honest line + "confirm on call" where price/detail unverified — no invented prices, no fake before/afters.
- **Imagery:** photographic hero in first viewport (real clinic/doctor photography when supplied; until then, art-directed warm clinical stock — Chennai light, pearl/teal grade, no blue-filter dentist clichés, no watermarked/AI-hands images). Duotone treatment only on dark bands (ink→teal, sparing). Doctors Dr V.K. Shakeel Ahmed + Dr V.K. Naveed Ahmed: name + role typography-led cards; no invented bios/qualifications/photos.

## 5. Layout & PERFECT FIT rules (360 → 1920)

- **Container** 1440px max, gutters fluid 20→64px (`clamp`). At 1920 content does **not** stretch — margins grow, type caps. Hero/gallery may bleed to 1680px.
- **Breakpoints (mobile-first):** 360 floor → 480 → 768 → 1024 → 1280 → 1440 → 1920. QA every page at **360, 390, 768, 1024, 1440, 1920**. Zero horizontal scroll at any width (`overflow-x: clip` on body as guardrail, root cause fixed, not hidden).
- **360 rules:** single column; hero type 44px min still fits "A gentler kind of dentistry" in ≤4 lines; tap targets ≥48px; sticky bottom call bar (Call 098408 62273 + Directions) with safe-area padding; tables → stacked cards; no hover-dependent content.
- **768:** 2-col treatment grid, split hero (type left / media right 55:45), header full nav collapses to menu below 1024.
- **1024–1440:** 12-col grid, asymmetric editorial splits (7/5, 8/4), sticky section side-labels, reviews marquee band.
- **1920:** same 1440 composition centred; dark bands full-bleed; background pearl texture scales, content unchanged.
- Fluid everything: spacing `--section-y` 72→160px, gaps, radii fixed. Images `aspect-ratio` locked (hero 4:5 mobile / 16:10 desktop, cards 4:3) + `object-fit: cover` — no layout shift (CLS ≈ 0). `100svh` for hero (never `100vh` mobile jump). Text never below 12px; HUD 11px mono only for labels.
- **Universal multi-page depth** (per locked standard): Home, Treatments index + individual treatment pages (RCT, crowns, fillings, cleaning, implants, orthodontics + confirm-on-call extras), Doctors, Reviews, Smile tools, Appointment/Visit, FAQ, Guides, Contact, Privacy/Terms/404 — all on this one system.

## 6. Motion — cinematic, maximum smoothness

- **Easings:** `--ease-out-expo` (reveals), `--ease-in-out-cine` (page transitions, preloader), spring-soft only for micro-interactions (button press, chip pop). No linear, no bounce theatre.
- **Preloader:** ≤900ms, pearl field, mono counter + clinic monogram draw-in, exits with cine ease; skips on repeat visit / reduced-motion.
- **Hero:** staggered line-mask reveal (70ms stagger, 1400ms), glass chips fade-rise after type, slow Ken-Burns ≤1.04 scale over 12s, parallax ≤48px.
- **Scroll:** IntersectionObserver reveals (28px rise + fade, 900ms expo, once only), smooth-scroll (Lenis-class) with native fallback, marquee reviews at constant slow speed, pause on hover/touch.
- **Page transitions:** 640ms pearl/ink wipe + content fade; header persists.
- **Micro:** magnetic primary CTA (desktop pointer-fine only, ≤6px), underline draw links, card lift, focus-visible teal ring always.
- **Performance guardrails:** transform/opacity only, `will-change` sparingly and removed after, 60fps budget, `prefers-reduced-motion` kills parallax/preloader/marquee (opacity fades remain). Animation never blocks content or the call CTA.

## 7. Voice in design (copy direction for other lanes)

Calm, clear, kind — mirrors reviews. Headline territory: "Painless dentistry, explained clearly." / "Triplicane's gentle smile clinic since 2005." No superlative fakery ("#1 in Chennai" banned), no invented offers/prices/counts. Every number on site must trace to real data above; anything else is "confirm on call".

## 8. Handoff checklist for Lanes 2–12

1. Import `tokens.css` first; use variables only — flag any needed new token back to Lane 1 instead of hard-coding.
2. One accent (teal), brass ≤2%, no gradients except hero glow exception.
3. Call-first CTAs (`tel:+919840862273`); no WhatsApp button until verified.
4. QA widths 360/390/768/1024/1440/1920, zero h-scroll, CLS≈0, reduced-motion pass.
5. Tamil name in header/footer/contact; Noto Sans Tamil loaded, `lang="ta"` on those spans.
