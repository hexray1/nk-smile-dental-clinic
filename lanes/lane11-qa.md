# Lane 11/12 — QA System (perfect-fit lock)

**Deliverable:** `lanes/qa-check.py` — stdlib-only static QA checker, coordinator runs it
after integration, before deploy. It never modifies the site. No dependencies, no network
unless `--check-images` is passed.

## Runbook (coordinator)

```bash
cd ~/workspace/nk-smile-dental-clinic

# 1. Normal gate (offline, fast)
python3 lanes/qa-check.py

# 2. Release gate — every WARN becomes FAIL; fix or explicitly waive each one
python3 lanes/qa-check.py --strict

# 3. Before deploy — also HEAD-check every remote image URL
python3 lanes/qa-check.py --strict --check-images

# Machine-readable (for logging / diffing runs)
python3 lanes/qa-check.py --json > /tmp/nk-qa.json
```

Exit codes: `0` ship (warnings allowed unless `--strict`) · `1` failures — fix before
deploy · `2` bad invocation / site root missing.

Options: positional `SITE_ROOT` (default: parent of `lanes/`) · `--expected a.html,b.html`
override core-page list · `--no-core` skip core-page check · `--min-pages N` (default 14) ·
`--phone` override locked number (only on Sir/coordinator order) · `--strict` · `--json` ·
`--check-images`.

## What it validates

| # | Category | FAIL | WARN |
|---|----------|------|------|
| 1 | pages | <14 `.html` pages; any of 14 core pages missing (index, about, treatments, doctors, gallery, reviews, smile-tools, appointment, faq, contact, guides, privacy, terms, 404) | sitemap.xml / robots.txt / favicon missing |
| 2 | titles | missing/empty or duplicate `<title>`; 0 `<h1>`; duplicate ids | title lacks "NK Smile" or >65 chars (lane-12 target ≤60); missing rel=canonical; meta description missing/>170; missing lang/charset; >1 `<h1>` |
| 3 | links | any internal href/src/action/srcset that doesn't resolve (clean-URL `.html` + directory `index.html` fallbacks honoured); dead `#fragment` anchors | — |
| 4 | phone | `tel:+919840862273` missing on index/contact/appointment; **any other `tel:` number anywhere** | locked number missing on other pages (sticky call CTA expected) |
| 5 | maps | no Google Maps link on contact.html | no Maps link on index.html |
| 6 | no-fake | prices (₹/Rs./INR/$ amounts, "starting at", EMI, per-month); WhatsApp (`wa.me`, `api.whatsapp.com`, the word); generated/placeholder labels (lorem ipsum, AI-generated, placeholder, TODO, coming soon…) | degree tokens (BDS/MDS/MBBS/PhD/FICO…) and superlatives ("#1", "best dentist in", "100% success", "guaranteed") — static check can't prove a degree real, so each hit must be verified against source data by coordinator; `--strict` makes them FAIL |
| 7 | images | `<img>` without alt; local image file missing; remote image HEAD ≠ 2xx/3xx (only with `--check-images`) | empty alt (non-decorative), missing width/height (CLS), local image >600 KB, remote images unverified (flag off) |
| 8 | hero | index has no hero region (section/header/div with class/id containing `hero…`, e.g. `hero`, `hero3`, `home-hero`), or hero lacks `<h1>`, visual (img/picture/video), or call/appointment/contact CTA | — |
| 9 | device | viewport meta missing / no `width=device-width` on any page; no `overflow-x: clip/hidden` guard; no CSS at all | <3 `clamp()`; breakpoints not ≥3 incl. ≤640px and ≥1024px; no ≥44px min-height/width tap-target rule; no `env(safe-area-inset-*)`; no border-box; no `img{max-width:100%}` |
| 10 | smoothness | transition/@keyframes animating layout properties (width/height/top/left/margin/padding/font-size…); motion present but no `prefers-reduced-motion` block | `transition: all`; `will-change` used >10× |
| 11 | generator-look | gradients >15 · backdrop-filter >10 · distinct hex colours >80 · `!important` >40 · inline styles >80 | gradients >6 · backdrop >4 · colours >40 · `!important` >10 · inline styles >20 · emoji in visible text >12 |

Detail pages (treatments/*, doctors/*, guides/*) are **discovered**, not hardcoded — slugs
belong to other lanes. `lanes*/` fragment dirs are excluded from page/CSS discovery.
If the integrated sitemap's core set differs from the default 14, pass `--expected`.

## Test evidence (24 Dec 2026, this lane)

- `python3 -m py_compile` — syntax OK. `--help` OK.
- **Clean synthetic fixture** (14 core pages, locked phone, Maps, hero, fluid CSS):
  `PASS=24 WARN=0 FAIL=0 -> SHIP`, exit 0; also passes `--strict`; `--json` parses.
- **Poisoned fixture** (₹ price + "starting at", wa.me link, wrong tel:, broken link,
  MDS + "#1/best/100% success" claims, alt-less remote img, `transition: all`,
  `transition: width`, 20 gradients + 20 backdrop-filters):
  every poison caught — `FAIL=8 WARN=5`, exit 1.
- **Empty site root** (current pre-integration state): graceful `FAIL=16` listing all
  missing core pages, exit 1 — no crash.
- **Real-site cross-check vs Indurkar v2/v3** (34 pages): pages/titles/links/maps/hero/
  no-fake/device all PASS; phone FAILs correctly (different clinic's number — proves the
  lock works); smoothness FAIL ×9 (real width/height transitions) and generator-look
  FAIL ×5 (282 gradients, 126 backdrop-filters…) — real signals, exactly the flood the
  locked standard bans. Two false positives found and fixed during this check:
  "Doctors. 0…" matching `Rs. 0` (word-boundary guard) and `class="hero3"` hero marker.

## Limits (honest)

Static analysis only. It cannot prove visual quality, real-device fit (Sir's phone check
still required), animation *feel*, or that a stated degree/review/rating is genuine —
degree/claim WARNs are the coordinator's manual verify list. Remote-image HEAD checks can
false-fail on hotlink protection (403 → GET-range fallback is attempted). Tap-target and
generator-look checks are heuristics with documented thresholds, not measurements.
