# LANE 12/12 — SEO / DEPLOY RUNBOOK
## NK Smile and Profile Dental Clinic & Orthodontic Center, Chennai 600005

**Status: runbook only — NOT deployed by this lane.** Coordinator deploys after Sir's haan.
**Verified facts used (nothing else):** phone `098408 62273` · Google rating 5.0 / 308 reviews ·
hours Mon–Sat 10:00–13:00 + 17:30–21:00, Sun 10:00–13:00 · coords 13.0640113, 80.2741105 ·
plus code 377F+JJ (Chennai) · Maps https://maps.app.goo.gl/pbDq4mYkVguiJYYx6 ·
repo/project name `nk-smile-dental-clinic`.
**Assumed canonical base (confirm at deploy):** `https://nk-smile-dental-clinic.vercel.app`
— if Vercel assigns a different production domain, find/replace this base in canonicals, OG,
schema `@id`/`url`, sitemap and robots BEFORE announcing the link. Never guess a live URL.
**NOT verified → never publish as fact:** street address (only locality+PIN+plus code known),
doctor names/degrees, prices, WhatsApp availability, email, founding year, patient counts,
"best/#1 in Chennai", treatment list beyond orthodontics implied by the clinic name.
Unverified items either stay out or are labelled "confirm on call: 098408 62273".

Deliverables in this folder: `lane12-seo-deploy.md` (this file) · `schema.json` ·
`sitemap.xml.template` · `manifest.webmanifest.template` · `robots.txt.template` (bonus).

---

## 1. Per-page title / meta / OG pattern

### Global rules
- Title ≤ 60 chars where possible, unique per page, keyword-first, brand last:
  `{Page Topic} in Chennai | NK Smile Dental Clinic`
  Homepage exception (brand + category + city): see table.
- Meta description 140–160 chars, unique, includes one verified trust signal
  (5.0★/308 on Google OR hours OR phone) + one action ("Call 098408 62273").
  No invented claims, no price, no "#1/best" superlatives.
- Canonical on EVERY page: absolute cleanUrl form, no `.html`, no trailing slash
  except homepage `/`. Requires `vercel.json` → `{"cleanUrls": true, "trailingSlash": false}`.
- `<html lang="en-IN">`, viewport, charset first in head.
- OG/Twitter identical title+description to the page's own (never copy homepage OG sitewide):
  `og:type=website` (articles/guides: `article`), `og:site_name=NK Smile and Profile Dental Clinic & Orthodontic Center`,
  `og:locale=en_IN`, `og:url`=canonical, `twitter:card=summary_large_image`.
- `og:image`: ONE real clinic/hero image, 1200×630, absolute URL, e.g.
  `https://nk-smile-dental-clinic.vercel.app/assets/og-cover.jpg` + `og:image:alt`.
  If no real photo exists yet, omit og:image rather than using stock/AI passed off as the clinic.
- Favicon: `favicon.svg` + `apple-touch-icon` 180×180 + manifest link (see §3).
- Phone everywhere as `tel:+919840862273`, displayed `098408 62273`.
  Directions everywhere link the Maps URL above. No WhatsApp CTA until number verified on WhatsApp.

### Head snippet pattern (fill per page)
```html
<title>{TITLE}</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="https://nk-smile-dental-clinic.vercel.app{PAGE_PATH}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="NK Smile and Profile Dental Clinic & Orthodontic Center">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="https://nk-smile-dental-clinic.vercel.app{PAGE_PATH}">
<meta property="og:image" content="https://nk-smile-dental-clinic.vercel.app/assets/og-cover.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{TITLE}">
<meta name="twitter:description" content="{DESC}">
<meta name="twitter:image" content="https://nk-smile-dental-clinic.vercel.app/assets/og-cover.jpg">
```

### Page table (apply to every page actually built; delete rows not built)
| Path | Title pattern | Description must contain |
|---|---|---|
| `/` | `NK Smile Dental Clinic & Orthodontic Center, Chennai` | 5.0★/308 Google, Mon–Sat hours, call CTA |
| `/treatments` | `Dental Treatments in Chennai \| NK Smile Dental Clinic` | treatment range actually listed on page + call CTA |
| `/treatments/{slug}` | `{Treatment} in Chennai \| NK Smile Dental Clinic` | what it is, who it's for, "confirm suitability on call" |
| `/about` | `About NK Smile Dental Clinic, Chennai 600005` | location/hours only — no invented history |
| `/doctors` + `/doctors/{slug}` | `Our Dentists \| NK Smile Dental Clinic Chennai` / `Dr. {Verified Name} \| NK Smile Dental Clinic` | only verified name/degree; if unverified, page says details on call |
| `/appointment` | `Book a Dental Appointment in Chennai \| NK Smile` | hours incl. Sunday 10–1, phone CTA |
| `/reviews` | `Patient Reviews — 5.0★ on Google \| NK Smile Chennai` | "308 Google reviews", link out to Maps listing |
| `/gallery` | `Clinic Gallery \| NK Smile Dental Clinic Chennai` | real photos only, alt text each |
| `/smile-tools` | `Smile Tools & Cost Guidance \| NK Smile Chennai` | no invented prices; "exact quote after examination" |
| `/guides` + `/guides/{slug}` | `Dental Care Guides \| NK Smile Chennai` / `{Guide Topic} \| NK Smile Dental Clinic` | plain-language, no medical guarantees |
| `/faq` | `Dental FAQs — Hours, Booking, Location \| NK Smile` | hours, phone, Chennai 600005 |
| `/contact` | `Contact NK Smile Dental Clinic, Chennai 600005` | phone, hours, plus code 377F+JJ, Maps link |
| `/privacy`, `/terms` | `Privacy Policy \| NK Smile Dental Clinic` etc. | `meta robots: index,follow` is fine; keep in sitemap at 0.3 |
| `/404` | `Page Not Found \| NK Smile Dental Clinic` | `<meta name="robots" content="noindex">`, NOT in sitemap, links home + call |

### On-page SEO checks
- Exactly one `<h1>` per page containing the page topic (+ Chennai on commercial pages).
- Internal links: every treatment ↔ appointment/contact; footer NAP block identical sitewide:
  name, Chennai 600005, 098408 62273, hours. NAP must match schema + Google listing character-wise.
- Images: descriptive filenames + alt, width/height set, lazy-load below fold, hero eager.
- BreadcrumbList JSON-LD optional on treatment/guide pages (real hierarchy only).
- FAQPage JSON-LD only if FAQ Q&A is visible verbatim on that page.

## 2. Dentist JSON-LD — `schema.json` (verified fields only)
- Paste contents of `schema.json` inside `<script type="application/ld+json">` on homepage
  (and contact page). One entity, `@id …/#dentist`; other pages reference it, don't duplicate variants.
- Included: `@type Dentist`, name, url, telephone `+91-98408-62273`, PostalAddress
  (locality Chennai, PIN 600005, country IN — **no streetAddress, none verified**),
  geo 13.0640113/80.2741105, `hasMap` = Maps link, openingHoursSpecification
  (Mon–Sat two intervals, Sun one — split shifts modelled as separate entries, correct per schema.org).
- Deliberately OMITTED until verified: streetAddress, image/logo (add real hosted URLs when they exist),
  priceRange, email, sameAs (no verified socials), founder/employee, medicalSpecialty claims,
  `aggregateRating` (below).
- **aggregateRating decision: EXCLUDE.** Justification: (1) the 5.0/308 figure belongs to the
  Google listing, not first-party reviews collected on this site — copying it into own-site
  schema misattributes the source; (2) Google treats self-serving review markup on
  LocalBusiness/Dentist pages as ineligible for review rich results and a spam-policy risk;
  (3) the number will drift as new Google reviews land, making the schema stale/false.
  Correct use: display visibly as "Rated 5.0 on Google · 308 reviews" with a link to the Maps
  listing (attributed, verifiable, always current at click). Revisit only if the clinic collects
  genuine first-party reviews on-site, then mark up those with reviewCount matching visible reviews.
- Validate before deploy: schema.org validator + Google Rich Results Test on the live URL;
  fix errors, ignore "missing optional field" warnings for unverified fields.

## 3. Sitemap / robots / PWA
- `sitemap.xml.template` → copy to root `sitemap.xml` after page list freezes: set real
  `lastmod`, one row per built page (incl. each treatment/doctor/guide), cleanUrl form, no 404.
- `robots.txt.template` → root `robots.txt` (Allow all + Sitemap line with final base).
- `manifest.webmanifest.template` → root `manifest.webmanifest`: replace the two
  `REPLACE_WITH_LOCKED_*_HEX` tokens with design-lane palette (this lane does not invent colours),
  remove `_comment`, confirm `/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` exist.
  Link in every head: `<link rel="manifest" href="/manifest.webmanifest">` +
  `<meta name="theme-color" content="{same locked accent hex}">`.
  No service worker promised — manifest alone = installable-lite; add SW only if a lane builds/tests one.
- `vercel.json` at root: `{"cleanUrls": true, "trailingSlash": false}` (+ security/cache headers
  only if coordinator approves; keep minimal to avoid breaking static assets).

## 4. GitHub push route (verified 24 Dec 2026)
- `gh` CLI exists (v2.102.0) but **`gh auth status` = NOT logged in** — do not use `gh`,
  do not start `gh auth login` (interactive, not needed).
- Route = `custom.github` connector helper (token credential, account hexray1, per
  `~/workspace/custom-connectors/custom.github/CONNECTOR.md`):
  ```bash
  # 1. Prove access (harmless read) before any write
  python3 ~/workspace/custom-connectors/custom.github/bin/github_api.py get-user
  #    expect login hexray1; on 401 stop — token re-entry via secure connector page, never chat
  # 2. Create repo (public; skip if get-repo shows it already exists)
  python3 ~/workspace/custom-connectors/custom.github/bin/github_api.py get-repo hexray1 nk-smile-dental-clinic
  python3 ~/workspace/custom-connectors/custom.github/bin/github_api.py create-repo nk-smile-dental-clinic --public --description "NK Smile and Profile Dental Clinic & Orthodontic Center, Chennai — website"
  # 3. Upload EVERY site file (helper = Contents API, one file per call, base64, binary-safe)
  python3 ~/workspace/custom-connectors/custom.github/bin/github_api.py put-file hexray1 nk-smile-dental-clinic index.html ~/workspace/nk-smile-dental-clinic/index.html --message "Add index.html"
  #    …repeat per file with its repo-relative path (treatments/x.html, assets/…, sitemap.xml, robots.txt, manifest.webmanifest, vercel.json)
  ```
- File list generation (site files only — exclude `lanes/`, `.vercel/`, `.git/`, templates):
  `cd ~/workspace/nk-smile-dental-clinic && find . -type f -not -path './lanes/*' -not -path './.vercel/*' -not -name '*.template' | sort`
  Upload sequentially, log each returned `html_url`; on any failure STOP, check state with
  `get-repo`/contents read before retrying (first attempt may have landed).
- **Known helper limit:** `put-file` has no `sha` parameter → it CREATES files; updating an
  existing file will fail. First push: upload final files once, completely. Later updates:
  adapt the git-trees commit method in `~/workspace/tools/gh_helper.py` (blob→tree→commit→ref,
  one atomic commit; change its OWNER/REPO constants to hexray1/nk-smile-dental-clinic) —
  or extend the helper with sha lookup. Never force-push, never delete repo to "fix" an update.
- Verify push: `get-repo` (default branch, size) + spot-check 3 files' `html_url` return 200.

## 5. Vercel deploy route — CLI only, NEVER connector (verified 24 Dec 2026)
- **Real CLI:** `~/workspace/tools/vercel-cli/node_modules/.bin/vercel` — Vercel CLI 65.15.0,
  `whoami` = `hexray` (already authenticated; auth in `~/.local/share/com.vercel.cli/`).
- **Trap:** `/opt/hatch/bin/vercel` is the Muse connector shim (`status/authorize-url/call-tool`),
  NOT the Vercel CLI — never deploy through it. Bare `vercel` on PATH resolves to that shim, so
  always call the full tools path (alias `V=~/workspace/tools/vercel-cli/node_modules/.bin/vercel`).
- Deploy sequence (coordinator runs, after Sir's deploy haan; static site, no build step):
  ```bash
  V=~/workspace/tools/vercel-cli/node_modules/.bin/vercel
  cd ~/workspace/nk-smile-dental-clinic
  $V whoami                                   # expect: hexray
  $V link --yes --project nk-smile-dental-clinic   # creates/links project, writes .vercel/project.json
  $V deploy --dry                             # inspect detected files; lanes/ must NOT be in upload set
  $V deploy --prod --yes                      # production deploy; capture returned URL verbatim
  $V inspect <returned-url> --wait            # expect Ready
  ```
  - If `lanes/` appears in `--dry` output, add `.vercelignore` containing `lanes/` and re-check.
  - If project name is taken/renamed, production domain changes → update canonical base (§1)
    everywhere and redeploy before sharing. Report only the URL the CLI actually returned.
  - GitHub↔Vercel auto-deploy is optional later; CLI deploy above is the sanctioned route.

## 6. Deploy + verify checklist (ALL pages, coordinator)
Pre-deploy:
- [ ] Final page list frozen; sitemap/robots/manifest copied from templates, placeholders gone
      (`grep -rn "YYYY-MM-DD\|REPLACE_WITH\|{TITLE}\|{DESC}" --exclude-dir=lanes .` = empty)
- [ ] Schema pasted on home+contact; titles/descriptions unique (`grep -h "<title>" *.html */*.html | sort | uniq -d` = empty)
- [ ] All phone links `tel:+919840862273`; all directions links = Maps URL; no WhatsApp/unverified claims
- [ ] Local link check: every internal href resolves to a built file; no `.html` in canonicals/sitemap
- [ ] Images real + alt + dimensions; og-cover 1200×630 exists or og:image omitted
GitHub:
- [ ] `get-user` = hexray1 → repo created/exists → all site files uploaded, failures = 0, spot-check 200s
Vercel:
- [ ] `whoami` = hexray → link → `deploy --dry` clean (no lanes/) → `deploy --prod --yes` → inspect Ready
Live verify (every sitemap URL, scripted + eyeball homepage on phone):
- [ ] `for u in $(grep -o 'https://[^<]*' sitemap.xml); do curl -s -o /dev/null -w "%{http_code} $u\n" "$u"; done` → all 200
- [ ] `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/favicon.svg` → 200, correct content-type
- [ ] Unknown path → custom 404 with noindex; `http://` and `.html` variants redirect to canonical
- [ ] View-source homepage: canonical, OG, JSON-LD present; Rich Results Test = no errors
- [ ] Tap-to-call + Maps link work on phone; hours shown Mon–Sat split shift + Sun 10–1 exactly
- [ ] Report to Sir: live URL first line, page count, repo URL, what's unverified/pending
      (street address, WhatsApp, doctor details, clinic not contacted unless Sir orders outreach)
