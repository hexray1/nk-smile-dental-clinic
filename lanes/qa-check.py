#!/usr/bin/env python3
"""
qa-check.py — NK Smile Dental Clinic site QA checker (Lane 11/12, perfect-fit lock).

Stdlib-only static checker the coordinator runs AFTER integration, before deploy.
It never modifies the site. Exit codes: 0 = pass (warnings allowed unless
--strict), 1 = failures found, 2 = bad invocation / site root missing.

Usage:
    python3 lanes/qa-check.py [SITE_ROOT] [options]

    SITE_ROOT            Default: parent dir of this script's folder
                         (i.e. ~/workspace/nk-smile-dental-clinic).
    --check-images       HEAD-check remote <img>/srcset URLs (network; off by
                         default so the normal run is fully offline).
    --strict             Promote every WARN to FAIL (release gate).
    --json               Machine-readable JSON report instead of text.
    --expected a.html,b.html
                         Override the expected core-page list (comma separated,
                         paths relative to SITE_ROOT).
    --no-core            Skip the expected core-page existence check (still
                         checks every .html file found).
    --min-pages N        Fail if fewer than N .html pages exist (default 14).
    --phone +91XXXXXXXXXX
                         Override the locked clinic phone (default
                         +919840862273). Only change on Sir/coordinator order.

What it validates
-----------------
1. Pages/titles   Core pages exist; every page has a non-empty, unique <title>,
                  meta description, lang, charset, exactly one <h1>, no
                  duplicate ids, alt text on images.
2. Internal links Every internal href/src/action resolves to a real file
                  (clean-URL ".html" and directory index.html fallbacks),
                  and every #fragment points at an existing id.
3. Phone lock     tel:+919840862273 present (index/contact/appointment = FAIL
                  if missing, other pages = WARN); any *other* tel: number
                  anywhere = FAIL (wrong/fake number guard).
4. Maps links     A Google Maps link on contact (FAIL) and index (WARN).
5. No-fake audit  Prices (₹ / Rs. / INR / $ amounts / "starting at" / EMI),
                  WhatsApp links (wa.me / whatsapp), generated/placeholder
                  labels (lorem ipsum, AI-generated, placeholder, TODO, ...)
                  = FAIL. Degree tokens (BDS/MDS/...) and superlative claims
                  ("#1", "best in", "100% success", "guaranteed") = WARN for
                  manual verification against source data (--strict = FAIL),
                  because a static checker cannot know if a degree is real.
6. Images         Local images exist; oversized local images WARN; remote
                  images HEAD-checked only with --check-images.
7. Hero markers   index.html has a hero region containing the <h1>, a visual
                  (img/picture/video) and a call/appointment CTA.
8. Device fit     viewport meta, clamp() fluid type, overflow-x clip/hidden,
                  >=3 breakpoints incl. small (<=640px) and large (>=1024px),
                  >=44px tap-target rule, env(safe-area-inset-*), border-box,
                  img{max-width:100%}.
9. Smoothness     Animations/transitions restricted to transform/opacity
                  (layout-property animation and `transition: all` flagged),
                  prefers-reduced-motion block required when motion exists,
                  will-change not sprayed everywhere.
10. Generator-look Gradient count, backdrop-filter count, distinct colour
                  count, !important count, inline-style count, emoji count —
                  heuristic thresholds, WARN first, FAIL when flooded.

Static analysis only: it cannot prove visual quality, real-device fit, or
that a stated degree/review is genuine. Those stay coordinator/Sir checks.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path

LOCKED_PHONE = "+919840862273"
BRAND = "NK Smile"

# Core page set mirrors the locked universal multi-page standard (Indurkar v2
# shape). Treatment/doctor/guide detail pages are discovered, not hardcoded,
# because their slugs belong to other lanes. Override with --expected if the
# integrated sitemap differs.
CORE_PAGES = [
    "index.html", "about.html", "treatments.html", "doctors.html",
    "gallery.html", "reviews.html", "smile-tools.html", "appointment.html",
    "faq.html", "contact.html", "guides.html", "privacy.html",
    "terms.html", "404.html",
]
PHONE_REQUIRED_PAGES = {"index.html", "contact.html", "appointment.html"}

MAPS_RE = re.compile(
    r"(google\.[a-z.]+/maps|maps\.google\.|maps\.app\.goo\.gl|goo\.gl/maps)",
    re.I,
)
PRICE_RE = re.compile(
    r"(₹\s?\d|(?<![A-Za-z])Rs\.?\s?\d|(?<![A-Za-z])INR\s?\d|\$\s?\d"
    r"|\d[\d,]*\s*(?:/-|rupees\b)|starting\s+(?:at|from)\b|\bEMI\b"
    r"|per\s+month\b)",
    re.I,
)
WHATSAPP_RE = re.compile(r"(wa\.me/|api\.whatsapp\.com|whatsapp)", re.I)
GENERATED_RE = re.compile(
    r"(lorem\s+ipsum|ai[-\s]generated|generated\s+(?:image|photo|content)"
    r"|placeholder|sample\s+text|dummy\s+(?:text|content)|TODO|FIXME"
    r"|coming\s+soon|under\s+construction|your\s+(?:clinic|text|name)\s+here)",
    re.I,
)
DEGREE_RE = re.compile(
    r"\b(BDS|MDS|MBBS|BAMS|BHMS|PhD|FICO|FAGE|PGDCC|M\.?Orth|D\.?Orth)\b"
)
CLAIM_RE = re.compile(
    r"(#\s?1\b|number\s+one|best\s+(?:dentist|dental|clinic)\s+in"
    r"|100%\s+(?:success|painless|guarantee)|guaranteed\s+(?:result|painless)"
    r"|world[-\s]class|state[-\s]of[-\s]the[-\s]art)",
    re.I,
)
EMOJI_RE = re.compile(
    "[\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]"
)
VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
}


class Finding:
    __slots__ = ("level", "category", "where", "message")

    def __init__(self, level, category, where, message):
        self.level = level          # PASS | WARN | FAIL
        self.category = category
        self.where = where
        self.message = message

    def as_dict(self):
        return {"level": self.level, "category": self.category,
                "where": self.where, "message": self.message}


class PageParser(HTMLParser):
    """Collect everything the checks need from one HTML file."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = ""
        self._in_title = False
        self.lang = None
        self.charset = False
        self.viewport = None
        self.meta_description = None
        self.canonical = None
        self.h1_count = 0
        self.ids = []
        self.links = []          # (attr, url) for a/link/script/img/source/form/iframe/video
        self.images = []         # dicts: src, alt, width, height, loading
        self.tel_links = []
        self.inline_style_count = 0
        self.style_blocks = []
        self._in_style = False
        self._style_buf = []
        self.text_parts = []
        self.hero = {"found": False, "has_h1": False, "has_visual": False,
                     "has_cta": False}
        self._stack = []         # (tag, is_hero_root)

    def _hero_depth(self):
        return sum(1 for _, is_hero in self._stack if is_hero)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang")
        if tag == "meta":
            if a.get("charset"):
                self.charset = True
            name = (a.get("name") or "").lower()
            if name == "viewport":
                self.viewport = a.get("content") or ""
            if name == "description":
                self.meta_description = a.get("content") or ""
            if (a.get("http-equiv") or "").lower() == "content-type" \
                    and "charset" in (a.get("content") or ""):
                self.charset = True
        if tag == "link" and (a.get("rel") or "").lower() == "canonical":
            self.canonical = a.get("href")
        if tag == "title":
            self._in_title = True
        if tag == "style":
            self._in_style = True
            self._style_buf = []
        if tag == "h1":
            self.h1_count += 1
            if self._hero_depth():
                self.hero["has_h1"] = True
        if a.get("id"):
            self.ids.append(a["id"])
        if a.get("style"):
            self.inline_style_count += 1

        marker = " ".join(filter(None, [a.get("class"), a.get("id"),
                                        a.get("data-hero")])).lower()
        is_hero = bool(re.search(r"\bhero[\w-]*", marker)) \
            and tag in ("section", "header", "div", "main")
        if is_hero:
            self.hero["found"] = True
        if tag not in VOID_TAGS:
            self._stack.append((tag, is_hero))

        for attr in ("href", "src", "action", "poster"):
            if a.get(attr):
                self.links.append((f"{tag}[{attr}]", a[attr].strip()))
        if a.get("srcset"):
            for candidate in a["srcset"].split(","):
                url = candidate.strip().split()[0] if candidate.strip() else ""
                if url:
                    self.links.append((f"{tag}[srcset]", url))
        href = (a.get("href") or "").strip()
        if href.lower().startswith("tel:"):
            self.tel_links.append(href[4:].replace(" ", "").replace("-", ""))
        if tag == "img":
            self.images.append({
                "src": (a.get("src") or "").strip(),
                "alt": a.get("alt"),
                "width": a.get("width"), "height": a.get("height"),
                "loading": (a.get("loading") or "").lower(),
            })
        if self._hero_depth() or is_hero:
            if tag in ("img", "picture", "video"):
                self.hero["has_visual"] = True
            if tag == "a" and (href.lower().startswith("tel:")
                               or "appointment" in href.lower()
                               or "contact" in href.lower()):
                self.hero["has_cta"] = True

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if self._stack and self._stack[-1][0] == tag:
            self._stack.pop()

    def handle_endtag(self, tag):
        if tag == "link" and (a.get("rel") or "").lower() == "canonical":
            self.canonical = a.get("href")
        if tag == "title":
            self._in_title = False
        if tag == "style":
            self._in_style = False
            self.style_blocks.append("".join(self._style_buf))
        # Pop up to and including the matching open tag (tolerant of bad nesting).
        for i in range(len(self._stack) - 1, -1, -1):
            if self._stack[i][0] == tag:
                del self._stack[i:]
                break

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._in_style:
            self._style_buf.append(data)
        elif data.strip():
            self.text_parts.append(data.strip())


def is_external(url: str) -> bool:
    return bool(re.match(r"^(https?:)?//", url, re.I))


def is_skippable(url: str) -> bool:
    return (not url or url.startswith(("#", "mailto:", "tel:", "sms:",
                                        "data:", "javascript:", "blob:")))


def resolve_internal(root: Path, page: Path, url: str):
    """Return (target_path_or_None, fragment). None = does not resolve."""
    split = urllib.parse.urlsplit(url)
    path_part = urllib.parse.unquote(split.path)
    fragment = split.fragment
    if not path_part:                       # pure #fragment on same page
        return page, fragment
    if path_part.startswith("/"):
        candidate = root / path_part.lstrip("/")
    else:
        candidate = (page.parent / path_part)
    candidate = Path(re.sub(r"/+", "/", str(candidate)))
    # Normalise .. / . without requiring existence.
    parts = []
    for part in candidate.parts:
        if part == "..":
            if parts:
                parts.pop()
        elif part != ".":
            parts.append(part)
    candidate = Path(*parts) if parts else root
    if candidate.is_file():
        return candidate, fragment
    if candidate.is_dir() and (candidate / "index.html").is_file():
        return candidate / "index.html", fragment
    if not candidate.suffix and candidate.with_suffix(".html").is_file():
        return candidate.with_suffix(".html"), fragment   # clean URL
    if path_part.endswith("/") and (candidate / "index.html").is_file():
        return candidate / "index.html", fragment
    return None, fragment


def head_check(url: str, timeout: float = 8.0):
    """Return (ok, detail) for a remote image URL. HEAD, GET-range fallback."""
    if url.startswith("//"):
        url = "https:" + url
    req = urllib.request.Request(url, method="HEAD",
                                 headers={"User-Agent": "nk-smile-qa/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status < 400, f"HTTP {resp.status}"
    except urllib.error.HTTPError as exc:
        if exc.code not in (403, 405, 501):
            return False, f"HTTP {exc.code}"
    except Exception as exc:  # DNS/TLS/timeout — report, don't crash
        return False, f"{type(exc).__name__}: {exc}"
    req = urllib.request.Request(
        url, headers={"User-Agent": "nk-smile-qa/1.0", "Range": "bytes=0-0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status < 400, f"HTTP {resp.status} (GET fallback)"
    except Exception as exc:
        return False, f"{type(exc).__name__}: {exc}"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(
        description="NK Smile site QA checker (see module docstring).")
    ap.add_argument("root", nargs="?", default=None,
                    help="site root (default: parent of lanes/)")
    ap.add_argument("--check-images", action="store_true",
                    help="HEAD-check remote image URLs (network)")
    ap.add_argument("--strict", action="store_true",
                    help="promote WARN to FAIL")
    ap.add_argument("--json", action="store_true", help="JSON report")
    ap.add_argument("--expected", default=None,
                    help="comma-separated core pages, overriding the default set")
    ap.add_argument("--no-core", action="store_true",
                    help="skip core-page existence check")
    ap.add_argument("--min-pages", type=int, default=14)
    ap.add_argument("--phone", default=LOCKED_PHONE,
                    help=f"locked phone (default {LOCKED_PHONE})")
    args = ap.parse_args(argv)

    root = Path(args.root).expanduser().resolve() if args.root else \
        Path(__file__).resolve().parent.parent
    if not root.is_dir():
        print(f"ERROR: site root not found: {root}", file=sys.stderr)
        return 2
    phone = args.phone.replace(" ", "").replace("-", "")

    findings: list[Finding] = []

    def add(level, category, where, message):
        findings.append(Finding(level, category, where, message))

    def ok(category, where, message):
        add("PASS", category, where, message)

    def warn(category, where, message):
        add("WARN", category, where, message)

    def fail(category, where, message):
        add("FAIL", category, where, message)

    # ---- discover files -------------------------------------------------
    html_files = sorted(
        p for p in root.rglob("*.html")
        if not any(part.startswith("lanes")
                   for part in p.relative_to(root).parts)
        and "node_modules" not in p.parts
    )
    css_files = sorted(
        p for p in root.rglob("*.css")
        if not any(part.startswith("lanes")
                   for part in p.relative_to(root).parts)
        and "node_modules" not in p.parts
    )
    rel = lambda p: str(p.relative_to(root))  # noqa: E731

    if len(html_files) < args.min_pages:
        fail("pages", rel(root) if root != Path("/") else ".",
             f"only {len(html_files)} .html page(s), expected >= {args.min_pages} "
             "(universal multi-page standard; thin single-page = reject)")
    else:
        ok("pages", ".", f"{len(html_files)} .html pages found")

    # ---- 1. core pages exist -------------------------------------------
    if not args.no_core:
        core = ([p.strip() for p in args.expected.split(",") if p.strip()]
                if args.expected else CORE_PAGES)
        missing = [p for p in core if not (root / p).is_file()]
        for page in missing:
            fail("pages", page, "core page missing")
        if not missing:
            ok("pages", ".", f"all {len(core)} core pages exist")

    # ---- parse every page ----------------------------------------------
    pages: dict[Path, PageParser] = {}
    raw_html: dict[Path, str] = {}
    for path in html_files:
        text = path.read_text(encoding="utf-8", errors="replace")
        raw_html[path] = text
        parser = PageParser()
        try:
            parser.feed(text)
            parser.close()
        except Exception as exc:
            fail("pages", rel(path), f"HTML parse error: {exc}")
        pages[path] = parser

    # ---- 1b. titles / meta / structure ---------------------------------
    titles = Counter(p.title.strip() for p in pages.values() if p.title.strip())
    for path, p in pages.items():
        where = rel(path)
        title = p.title.strip()
        if not title:
            fail("titles", where, "missing/empty <title>")
        else:
            if titles[title] > 1:
                fail("titles", where, f"duplicate <title>: {title!r}")
            if BRAND.lower() not in title.lower() and path.name != "404.html":
                warn("titles", where, f"<title> lacks brand {BRAND!r}: {title!r}")
            if len(title) > 65:
                warn("titles", where,
                     f"<title> long ({len(title)} chars > 65; lane-12 target <=60)")
        if not p.meta_description:
            warn("titles", where, "missing meta description")
        elif len(p.meta_description) > 170:
            warn("titles", where,
                 f"meta description long ({len(p.meta_description)} chars > 170)")
        if not p.canonical and path.name != "404.html":
            warn("titles", where, "missing rel=canonical (lane-12 pattern)")
        if not p.lang:
            warn("titles", where, "missing <html lang>")
        if not p.charset:
            warn("titles", where, "missing charset meta")
        if p.h1_count != 1:
            (fail if p.h1_count == 0 else warn)(
                "titles", where, f"{p.h1_count} <h1> elements (expected exactly 1)")
        dup_ids = [i for i, n in Counter(p.ids).items() if n > 1]
        if dup_ids:
            fail("titles", where, f"duplicate id(s): {', '.join(sorted(dup_ids))}")
        for img in p.images:
            if img["alt"] is None:
                fail("images", where, f"<img> without alt: {img['src'][:80]}")
            elif img["alt"].strip() == "" and "decor" not in img["src"]:
                warn("images", where,
                     f"<img> empty alt (ok only if decorative): {img['src'][:80]}")
            if not (img["width"] and img["height"]):
                warn("images", where,
                     f"<img> without width/height (CLS risk): {img['src'][:80]}")
    if pages and not any(f.category == "titles" and f.level == "FAIL"
                         for f in findings):
        ok("titles", ".", "titles/meta/h1 structure clean")

    # ---- 2. internal links + fragments ---------------------------------
    broken = 0
    checked_links = 0
    for path, p in pages.items():
        for attr, url in p.links:
            if is_skippable(url) or is_external(url):
                continue
            checked_links += 1
            target, fragment = resolve_internal(root, path, url)
            if target is None:
                broken += 1
                fail("links", rel(path), f"broken {attr} -> {url}")
            elif fragment and target in pages \
                    and fragment not in pages[target].ids:
                broken += 1
                fail("links", rel(path),
                     f"fragment #{fragment} not found in {rel(target)} (via {url})")
        # same-page fragments
        for attr, url in p.links:
            if url.startswith("#") and len(url) > 1 and url[1:] not in p.ids:
                broken += 1
                fail("links", rel(path), f"dead in-page anchor {url}")
    if pages:
        (ok if broken == 0 else lambda *a: None)(
            "links", ".", f"{checked_links} internal links resolve, anchors ok")

    # ---- 3. phone lock ---------------------------------------------------
    for path, p in pages.items():
        where = rel(path)
        wrong = [t for t in p.tel_links if t != phone]
        for number in sorted(set(wrong)):
            fail("phone", where,
                 f"tel:{number} is not the locked clinic number {phone}")
        if phone not in p.tel_links:
            if path.name in PHONE_REQUIRED_PAGES and path.parent == root:
                fail("phone", where, f"tel:{phone} missing (required page)")
            else:
                warn("phone", where, f"tel:{phone} missing (sticky call CTA?)")
    if pages and all(phone in p.tel_links for p in pages.values()) \
            and not any(f.category == "phone" and f.level == "FAIL"
                        for f in findings):
        ok("phone", ".", f"tel:{phone} present on every page, no other numbers")

    # ---- 4. Maps links ---------------------------------------------------
    def page_has_maps(name):
        path = root / name
        return path in pages and bool(MAPS_RE.search(raw_html[path]))

    if (root / "contact.html").is_file():
        if page_has_maps("contact.html"):
            ok("maps", "contact.html", "Google Maps link present")
        else:
            fail("maps", "contact.html", "no Google Maps link on contact page")
    if (root / "index.html").is_file() and not page_has_maps("index.html"):
        warn("maps", "index.html", "no Google Maps link on homepage")

    # ---- 5. no-fake audit ------------------------------------------------
    for path in html_files:
        where, text = rel(path), raw_html[path]
        visible = " ".join(pages[path].text_parts)
        for label, regex, level in (
            ("price", PRICE_RE, "FAIL"),
            ("WhatsApp", WHATSAPP_RE, "FAIL"),
            ("generated/placeholder label", GENERATED_RE, "FAIL"),
            ("degree token (verify vs source)", DEGREE_RE, "WARN"),
            ("superlative claim (verify vs source)", CLAIM_RE, "WARN"),
        ):
            haystack = text if label == "WhatsApp" else visible
            hits = sorted(set(m.group(0) for m in regex.finditer(haystack)))
            if hits:
                add(level, "no-fake", where,
                    f"{label}: {', '.join(repr(h) for h in hits[:6])}")
    if pages and not any(f.category == "no-fake" for f in findings):
        ok("no-fake", ".", "no prices / WhatsApp / generated labels / "
                           "unverified degree or claim tokens")

    # ---- 6. images -------------------------------------------------------
    remote_images = set()
    for path, p in pages.items():
        for img in p.images:
            src = img["src"]
            if not src:
                warn("images", rel(path),
                     "<img> with empty src (ok only as JS lightbox shell)")
            elif is_external(src):
                remote_images.add(src)
            elif not is_skippable(src):
                target, _ = resolve_internal(root, path, src)
                if target is None:
                    fail("images", rel(path), f"local image missing: {src}")
                elif target.stat().st_size > 600_000:
                    warn("images", rel(path),
                         f"local image {src} is {target.stat().st_size // 1024} KB "
                         "(>600 KB, compress/WebP)")
    if remote_images and not args.check_images:
        warn("images", ".", f"{len(remote_images)} remote image URL(s) not "
                            "verified (rerun with --check-images)")
    if args.check_images:
        for url in sorted(remote_images):
            good, detail = head_check(url)
            (ok if good else fail)("images", url[:110], f"HEAD check: {detail}")

    # ---- 7. hero markers -------------------------------------------------
    index = root / "index.html"
    if index in pages:
        hero = pages[index].hero
        if not hero["found"]:
            fail("hero", "index.html",
                 "no hero region (section/header/div with class/id/data-hero "
                 "containing 'hero')")
        else:
            if not hero["has_h1"]:
                fail("hero", "index.html", "hero does not contain the <h1>")
            if not hero["has_visual"]:
                fail("hero", "index.html",
                     "hero has no visual (img/picture/video) in first viewport")
            if not hero["has_cta"]:
                fail("hero", "index.html",
                     "hero has no call/appointment/contact CTA")
            if all(hero.values()):
                ok("hero", "index.html", "hero + h1 + visual + CTA present")

    # ---- CSS corpus (external files + inline <style>) --------------------
    css_parts = []
    for css_path in css_files:
        css_parts.append(css_path.read_text(encoding="utf-8", errors="replace"))
    for p in pages.values():
        css_parts.extend(p.style_blocks)
    css = "\n".join(css_parts)
    css_clean = re.sub(r"/\*.*?\*/", "", css, flags=re.S)

    if not css.strip():
        fail("device", ".", "no CSS found (external .css or <style>) — "
                            "device/smoothness checks cannot pass")
    else:
        # ---- 8. device static assertions --------------------------------
        bad_viewport = [rel(p) for p, pg in pages.items()
                        if not pg.viewport
                        or "width=device-width" not in pg.viewport.replace(" ", "")]
        if bad_viewport:
            fail("device", ", ".join(bad_viewport[:6]),
                 "viewport meta missing or lacks width=device-width")
        else:
            ok("device", ".", "viewport meta on every page")

        clamp_count = len(re.findall(r"\bclamp\s*\(", css_clean))
        if clamp_count >= 3:
            ok("device", "css", f"fluid type: {clamp_count} clamp() uses")
        else:
            warn("device", "css",
                 f"only {clamp_count} clamp() use(s) — fluid type scale expected")

        if re.search(r"(html|body)[^{]*\{[^}]*overflow-x\s*:\s*(clip|hidden)",
                     css_clean, re.S) or \
                re.search(r"overflow-x\s*:\s*clip", css_clean):
            ok("device", "css", "overflow-x clip/hidden guard present")
        else:
            fail("device", "css",
                 "no overflow-x: clip/hidden on html/body (horizontal-scroll risk)")

        breakpoints = sorted(set(
            int(n) for n in re.findall(
                r"@media[^{]*\((?:max|min)-width\s*:\s*(\d+)px\)", css_clean)))
        if len(breakpoints) >= 3 and min(breakpoints) <= 640 \
                and max(breakpoints) >= 1024:
            ok("device", "css", f"breakpoints: {breakpoints}")
        else:
            warn("device", "css",
                 f"breakpoints {breakpoints or 'none'} — want >=3 incl. "
                 "<=640px and >=1024px")

        if re.search(r"min-(?:height|width)\s*:\s*(4[4-9]|[5-9]\d|\d{3,})px",
                     css_clean):
            ok("device", "css", ">=44px tap-target sizing rule present")
        else:
            warn("device", "css",
                 "no min-height/min-width >=44px rule (tap targets unverified)")

        if "env(safe-area-inset" in css_clean:
            ok("device", "css", "safe-area insets used")
        else:
            warn("device", "css", "no env(safe-area-inset-*) (notched phones)")

        if re.search(r"box-sizing\s*:\s*border-box", css_clean):
            ok("device", "css", "box-sizing: border-box present")
        else:
            warn("device", "css", "no box-sizing: border-box")

        if re.search(r"img[^{]*\{[^}]*max-width\s*:\s*100%", css_clean, re.S):
            ok("device", "css", "img { max-width: 100% } present")
        else:
            warn("device", "css", "no img { max-width: 100% } rule")

        # ---- 9. smoothness assertions ------------------------------------
        layout_props = (r"(?:width|height|top|left|right|bottom|margin|"
                        r"padding|font-size)")
        bad_transitions = re.findall(
            r"transition\s*:\s*([^;}]+)", css_clean)
        for value in bad_transitions:
            if re.search(r"\ball\b", value):
                warn("smoothness", "css",
                     f"`transition: all` ({value.strip()[:60]}) — name "
                     "transform/opacity explicitly")
            elif re.search(rf"\b{layout_props}\b", value):
                fail("smoothness", "css",
                     f"transition animates layout property: {value.strip()[:80]}")
        keyframe_props = set()
        for match in re.finditer(r"@keyframes[^{]+\{", css_clean):
            depth, i = 1, match.end()
            while i < len(css_clean) and depth:
                depth += {"{": 1, "}": -1}.get(css_clean[i], 0)
                i += 1
            keyframe_props.update(re.findall(
                r"([a-z-]+)\s*:", css_clean[match.end():i]))
        bad_keyframes = sorted(p for p in keyframe_props
                               if re.fullmatch(layout_props, p))
        if bad_keyframes:
            fail("smoothness", "css",
                 f"@keyframes animate layout properties: {', '.join(bad_keyframes)}")
        good_motion = len(re.findall(
            r"(?:transition|animation)[^;}]*\b(?:transform|opacity)\b",
            css_clean)) + len(keyframe_props & {"transform", "opacity"})
        if good_motion:
            ok("smoothness", "css",
               f"transform/opacity motion present ({good_motion} refs)")
        has_motion = bool(re.search(r"\b(?:transition|animation)\s*:", css_clean))
        if has_motion and "prefers-reduced-motion" not in css_clean:
            fail("smoothness", "css",
                 "motion present but no @media (prefers-reduced-motion) block")
        elif has_motion:
            ok("smoothness", "css", "prefers-reduced-motion respected")
        will_change = len(re.findall(r"will-change\s*:", css_clean))
        if will_change > 10:
            warn("smoothness", "css",
                 f"will-change used {will_change}x (>10 = memory/jank risk)")

        # ---- 10. generator-look heuristics --------------------------------
        gradients = len(re.findall(
            r"\b(?:linear|radial|conic)-gradient\s*\(", css_clean))
        backdrop = len(re.findall(r"backdrop-filter\s*:", css_clean))
        colours = len(set(c.lower() for c in re.findall(
            r"#[0-9a-fA-F]{3,8}\b", css_clean)))
        important = len(re.findall(r"!important", css_clean))
        inline_styles = sum(p.inline_style_count for p in pages.values())
        emoji = sum(len(EMOJI_RE.findall(" ".join(p.text_parts)))
                    for p in pages.values())

        def heuristic(name, count, warn_at, fail_at, advice):
            if count > fail_at:
                fail("generator-look", "css",
                     f"{name} = {count} (> {fail_at}: flood) — {advice}")
            elif count > warn_at:
                warn("generator-look", "css",
                     f"{name} = {count} (> {warn_at}) — {advice}")
            else:
                ok("generator-look", "css", f"{name} = {count}")

        heuristic("gradients", gradients, 6, 15,
                  "single disciplined accent, no gradient flood")
        heuristic("backdrop-filter", backdrop, 4, 10,
                  "glass everywhere = generator look + GPU cost")
        heuristic("distinct hex colours", colours, 40, 80,
                  "tighten to one palette")
        heuristic("!important", important, 10, 40, "specificity debt")
        heuristic("inline style attributes", inline_styles, 20, 80,
                  "move styling into the stylesheet")
        if emoji > 12:
            warn("generator-look", ".",
                 f"{emoji} emoji in visible text — luxury restraint, "
                 "use SVG icons")
        else:
            ok("generator-look", ".", f"emoji in text = {emoji}")

    # ---- sitemap / robots / favicon (soft) --------------------------------
    for name in ("sitemap.xml", "robots.txt", "favicon.svg"):
        if not (root / name).is_file() and not list(root.glob("favicon.*")):
            warn("pages", name, f"{name} missing")

    # ---- report ------------------------------------------------------------
    if args.strict:
        for f in findings:
            if f.level == "WARN":
                f.level = "FAIL"
    counts = Counter(f.level for f in findings)
    summary = {"root": str(root), "pages": len(html_files),
               "css_files": len(css_files), "pass": counts["PASS"],
               "warn": counts["WARN"], "fail": counts["FAIL"],
               "strict": args.strict, "check_images": args.check_images}

    if args.json:
        print(json.dumps({"summary": summary,
                          "findings": [f.as_dict() for f in findings]},
                         indent=2, ensure_ascii=False))
    else:
        by_cat = defaultdict(list)
        for f in findings:
            by_cat[f.category].append(f)
        order = ["pages", "titles", "links", "phone", "maps", "no-fake",
                 "images", "hero", "device", "smoothness", "generator-look"]
        print(f"NK Smile QA — {root}")
        print(f"pages={len(html_files)} css={len(css_files)} "
              f"phone={phone} strict={args.strict} "
              f"check_images={args.check_images}\n")
        for cat in order + [c for c in by_cat if c not in order]:
            if cat not in by_cat:
                continue
            print(f"[{cat}]")
            for f in by_cat[cat]:
                print(f"  {f.level:4} {f.where}: {f.message}")
        print(f"\nRESULT: PASS={counts['PASS']} WARN={counts['WARN']} "
              f"FAIL={counts['FAIL']} -> "
              f"{'SHIP' if counts['FAIL'] == 0 else 'FIX BEFORE DEPLOY'}")
    return 0 if counts["FAIL"] == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
