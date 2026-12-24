# LANE 8/12 — GALLERY / REVIEWS / SMILE TOOLS
## NK Smile Dental Clinic, Chennai

**Verified facts locked for this lane (do not alter):**
- Rating: **5.0 ★ · 308 reviews**
- Breakdown: **5★ 303 · 4★ 3 · 3★ 1 · 2★ 0 · 1★ 1** (= 308)
- Review themes: painless treatment, clear explanations, kind / patient care, hygienic clinic, affordable / fair pricing
- Known critical review: **one 3-star review mentioning crown fit** — shown honestly, never hidden
- Phone: **098408 62273** (`tel:+919840862273`)
- Hours: **Mon–Sat 10:00 AM–1:00 PM + 5:30–9:00 PM · Sun 10:00 AM–1:00 PM** (split hours; closed 1:00–5:30 PM Mon–Sat, closed Sun evening)
- No invented prices. No fake booking. No invented doctor names, addresses, awards, patient names, or before/after results in this lane.

**Files:** this spec + `lane08-tools.js` (vanilla JS, zero dependencies, drop-in).

---

## 1. GALLERY — `/gallery/`

### 1.1 Honesty rule (non-negotiable)
No stock photo may be captioned as this clinic, its team, or its patients. Until the clinic supplies real photos, every tile is a clearly-labelled placeholder frame: *"Clinic photo coming soon — call 098408 62273 to visit and see the clinic in person."* Before/after tiles must never be fabricated; that section ships only with real, consented patient photos + treatment + timeframe caption. This protects trust — the 5.0★/308 reputation is the asset; a fake gallery would spend it.

### 1.2 Structure
1. **Hero** — eyebrow `INSIDE NK SMILE`, H1 "A calm, hygienic space — see it before you sit in the chair.", sub: themes tie-in (hygienic + kind care are what reviewers mention most). CTA: Call 098408 62273 + "Plan your visit" → `/smile-tools/#planner`.
2. **Filter bar** (sticky on scroll, pill buttons, `aria-pressed`): All · Clinic & Hygiene · Treatment Rooms · Smiles & Results · Community & Care. Counts shown per filter (real counts only, computed from DOM).
3. **Masonry grid** — CSS columns (3 desktop / 2 tablet / 1 mobile ≤520px) or grid with varied aspect ratios (4:5, 1:1, 4:3). Lazy-load `loading="lazy"`, `decoding="async"`, descriptive `alt` (never keyword-stuffed), width/height set to prevent CLS.
4. **Category sections within All view** keep the same tiles; filtering animates with FLIP-lite (opacity/scale 240ms, `prefers-reduced-motion` respected).
5. **Hygiene strip** — 4 cards tied to review theme "hygienic": sterilised instruments, single-use disposables, disinfected chair between patients, clean waiting area. Copy marked *"Confirm exact protocols on your call"* if clinic hasn't verified each line — do not assert unconfirmed protocol detail as fact.
6. **Visit CTA band** — split hours stated plainly + call button. "Walk in during clinic hours, or call first so we keep time for you."

### 1.3 Lightbox spec
- Opens on tile click / Enter; `role="dialog" aria-modal="true"`, labelled by caption.
- Controls: Close (×, top-right, 44px target), Prev/Next arrows, keyboard ←/→/Esc, swipe on touch, counter `3 / 12`, caption + category chip below image.
- Focus trap inside dialog; focus returns to originating tile on close; body scroll locked; backdrop click closes.
- Image: `object-fit: contain`, max 92vw/86vh; pinch-zoom left to native browser (no custom zoom lib).
- Placeholder tiles open the same lightbox with the honest caption — no dead clicks.
- Implementation: `NKTools.gallery.init({selector, filterSelector})` in lane08-tools.js.

### 1.4 Tile data model
```html
<figure class="nk-tile" data-cat="hygiene" data-caption="...">
  <img src="..." alt="..." width="800" height="1000" loading="lazy">
  <figcaption>...</figcaption>
</figure>
```
Categories: `clinic` · `rooms` · `smiles` · `care`.

---

## 2. REVIEWS — `/reviews/`

### 2.1 Page copy (ready to paste)

**Hero eyebrow:** PATIENT REVIEWS · CHENNAI
**H1:** 5.0 stars. 308 reviews. Read them like we do — all of them.
**Sub:** Most patients rate NK Smile five stars. A few don't, and we show those too — including the one 3-star review about a crown fit. What people mention again and again: painless treatment, clear explanations, kind care, a hygienic clinic, and fair, affordable pricing.

**Rating summary card (never hide the breakdown):**
```
5.0 ★★★★★  ·  308 reviews
5★ ██████████████████████████████ 303
4★ █ 3
3★ █ 1
2★   0
1★ █ 1
```
Footnote: "Breakdown as shown on our public listing. Ratings change as new reviews arrive — call 098408 62273 if you'd like to ask us anything a review raised."

**Honesty block — "The reviews that aren't five stars":**
> Three 4-star, one 3-star and one 1-star review sit alongside 303 five-star ones. The 3-star review raised a concern about crown fit. We take that seriously: a crown should feel like your own tooth, and if yours doesn't, come back — fit can be checked and adjusted. If you ever leave unhappy, call 098408 62273 and tell us directly; we'd rather fix it than read about it.

Do NOT invent the reviewer's name, date, or exact words. Link out: "Read every review on Google" (href supplied by coordinator from verified listing — placeholder `#google-reviews` until then; never fabricate a URL).

**Theme explorer intro:** "What 308 patients keep saying — tap a theme to see what it means for your visit."

**Closing CTA:** "Join the 303 — or be the review that keeps us honest. Call 098408 62273. Mon–Sat 10 AM–1 PM & 5:30–9 PM, Sun 10 AM–1 PM."

### 2.2 Theme explorer
Five theme cards (data in `NKTools.reviews.themes`), each: theme, one-line patient-language summary, "what it means for you", related treatment links, call CTA.
1. **Painless treatment** — "I was scared, but it didn't hurt." → numbing, gentle pace, stop-anytime signal.
2. **Clear explanations** — "They explained every step and cost before starting." → options + estimate before treatment begins.
3. **Kind, patient care** — unhurried, listens first; good for anxious patients & elders.
4. **Hygienic clinic** — clean rooms, sterilised instruments, fresh disposables.
5. **Affordable / fair pricing** — cost discussed upfront; no surprise additions (see cost guidance §3.5 — no invented prices).

Interaction: click card → expands detail panel (accordion, one open at a time, `aria-expanded`), or filter chips that highlight matching quote-cards. Quote-cards: use **paraphrased theme summaries labelled as such** ("What patients commonly say") unless coordinator supplies verbatim Google review text with names — never invent a named testimonial.

### 2.3 Breakdown bar component
`NKTools.reviews.renderBreakdown(el)` renders bars from locked data `{5:303,4:3,3:1,2:0,1:1}`, widths relative to 308, zero-bar for 2★ shown explicitly (hiding it would be dishonest), accessible table fallback via `aria-label` + visually-hidden text.

---

## 3. SMILE TOOLS — `/smile-tools/`
All tools: client-side only, nothing submitted anywhere, no data stored, result always ends with honest next step = call **098408 62273** in clinic hours. Disclaimer on page: "These tools help you prepare for a conversation. They don't diagnose. Only an in-person examination can do that."

### 3.1 Treatment Finder
3 questions (concern → duration → priority) → maps to likely treatment pages to read + questions to ask on call. Concerns: tooth pain, sensitivity, broken/chipped tooth, missing tooth, crooked teeth, yellow/stained teeth, bleeding gums, wisdom tooth trouble, child's teeth, just a check-up/cleaning. Output: 1–3 treatments to discuss, urgency note, call script line. Never states "you need X" — always "patients with this often discuss X; the dentist confirms after examination."

### 3.2 Smile Assessment
6 self-check items (pain, bleeding, sensitivity, appearance confidence, last visit, habits) → score band: *Looking good — keep the routine* / *Worth a check-up soon* / *Book a visit this week*. Each answer contributes plain-language reason lines. No diagnosis, no percentage-health claims.

### 3.3 Symptom Guide
Pick symptom → possible common causes (general info), home comfort measures that are safe, red flags = "call now / seek urgent care" (swelling, fever, trauma, uncontrolled bleeding, pain preventing sleep), what the clinic will likely do first (examine, X-ray if needed, explain options). Emergency honesty: outside clinic hours with red flags → nearest hospital emergency; don't wait for 5:30 PM.

### 3.4 Appointment Planner (honest, split-hours aware)
NOT a booking system — labelled exactly that: **"Plan your call — this doesn't book an appointment."**
Inputs: preferred day (next 7 days generated from today), session (Morning 10–1 / Evening 5:30–9; Sunday evening disabled with reason "Closed Sunday evenings"), treatment/concern, name (optional, stays in browser).
Output: (a) Is the clinic open right now? (live check vs split hours, IST), (b) a ready-to-read **call script**: "Hello, I'm ___. I'd like an appointment for ___. Is ___ morning/evening available? What should I bring, and roughly how long will it take?" (c) tap-to-call button, (d) if currently closed: exact next opening time ("We reopen today at 5:30 PM" / "tomorrow 10:00 AM"). Copy-script button. No fake confirmation, no reference number, no "slot reserved" language anywhere.

### 3.5 Cost Guidance (no invented prices)
Explains what affects cost (treatment type, materials e.g. crown type, number of visits, X-ray/lab), how to get a real number: examination → written estimate before treatment starts → options at different price points where clinically sensible. "Affordable" theme quoted from reviews; EMI/payment questions listed as ask-on-call items (do not assert EMI exists). Every cost answer ends: "Exact cost only after examination — call 098408 62273 for guidance."

### 3.6 Site Search
`NKTools.search` — index of site pages (title, url, keywords, summary) covering home, treatments, doctors/about, gallery, reviews, smile tools, FAQ, contact/appointment, guides. Instant filter (title > keyword > summary scoring), keyboard navigable (↑/↓/Enter/Esc), highlight matched term, empty-state suggests calling. URLs are site-relative slugs for coordinator to align with final sitemap.

---

## 4. INTEGRATION NOTES FOR COORDINATOR
- Load `lane08-tools.js` with `defer`; call `NKTools.initAll()` or per-tool init with element IDs documented in file header.
- Styling hooks: `.nk-*` classes only; no inline styles except breakdown bar widths & lightbox. Theme via CSS variables `--nk-accent` etc. from design lane.
- Accessibility: all interactive elements real `<button>`s, focus-visible rings, aria-live polite for tool results, 44px targets, reduced-motion respected.
- SEO: Reviews page schema `AggregateRating` ratingValue 5.0 reviewCount 308 is truthful per listing — coordinator to confirm policy before adding; do not add fake individual `Review` schema entries.
- Placeholders needing clinic/coordinator input: real gallery photos + consent, Google reviews URL, verbatim review quotes if used, hygiene protocol confirmations, final treatment slug list for search index.
