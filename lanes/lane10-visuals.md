# LANE 10/12 — VISUALS VERIFIED · NK Smile 2030 Cinematic Dental Site

**Verified count: 44 / 44 images — HTTP 200, `image/jpeg`, HEAD-checked 24 Dec 2026 (curl `-I`, cross-origin Referer), AND every image visually inspected on contact sheets before inclusion.**
4 candidates were caught and replaced during visual QA (one ID resolved to an ocean sunset, one too dark, one near-duplicate pose, one messy foreground) — the list below is post-replacement, all re-verified 200.

## Honesty rules (non-negotiable for build)
- These are **stock photographs (Pexels licence — free commercial use, no attribution required)**. They must **never** be presented as NK Smile's actual clinic, doctors, patients, or treatment results.
- Captions stay **generic** (supplied per image below). No before/after framing, no named-doctor captions on §4, no testimonial quotes attached to §5 faces.
- No generator/AI labels needed — all are real photographs. Do not add "AI-generated" or fake "our clinic" alt text.
- Alt text below is descriptive and generic — use as-is.

## Consistent grade (one look across all 44)
Source series are already coherent (bright clinical whites, teal/blue scrubs, soft daylight). Lock it in CSS so mixed sources read as one shoot:
```css
img.grade{filter:saturate(.92) contrast(1.04) brightness(1.02)}
/* hero overlay for text legibility */
.hero::after{background:linear-gradient(100deg,rgba(6,24,32,.72),rgba(6,24,32,.15) 60%,transparent)}
```
Notes: cool down 5439183 (warm sunset cast), desaturate reds on 3845810, keep 6348688 + 6812547 for dark cinematic sections only.

## Responsive pattern (same ID, Pexels CDN params)
Verified URL form is `?auto=compress&cs=tinysrgb&w=1600`. For srcset, vary only `w` (800 / 1200 / 1600 / 2400) on the same path — standard Pexels CDN behaviour. `loading="lazy"` everywhere except hero (`fetchpriority="high"`).

## Hero pick justification
**Primary: 6812453** (landscape operatory, pale wood + white + dark floor). It is the only frame that reads "2030 premium clinic" at full-bleed: real depth (chair foreground → cabinetry → window light), a dark floor band that anchors white headline type, no faces to imply a fake patient/doctor, and no graphic procedure. Pair it with **3762408** (smile close-up) as a floating portrait panel/inset — space + smile in one viewport, both honest stock. **4269277** is the minimal alternative if headline needs maximum negative space. Portrait heroes (6812562 / 4269489 / 6627411) are for mobile crop + side panels, not desktop full-bleed.


## 1 · HERO (6)

| # | Image (HEAD 200 ✓) | Orient. | Alt text | Generic caption | Use |
|---|---|---|---|---|---|
| 1 | https://images.pexels.com/photos/6812453/pexels-photo-6812453.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Bright modern dental treatment room with a reclined dental chair, overhead light and pale wood cabinetry | A calm, modern treatment space | PRIMARY hero background — see justification |
| 2 | https://images.pexels.com/photos/4269277/pexels-photo-4269277.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Minimal white dental room with a black dental chair and geometric wall panels | Clean lines, quiet confidence | Hero alt / About opener; huge negative space for headline |
| 3 | https://images.pexels.com/photos/6812562/pexels-photo-6812562.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Dental team attending to a reclined person in a modern treatment room, dental scan on a screen behind | Care, explained at every step | Hero side-panel / mobile hero (portrait crop) |
| 4 | https://images.pexels.com/photos/4269489/pexels-photo-4269489.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Dental professional in grey scrubs examining a seated person beside a bright window | A gentle first check-up | Hero side-panel alt / consultation section |
| 5 | https://images.pexels.com/photos/6627411/pexels-photo-6627411.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Dental professional in teal scrubs leaning in to examine a reclined person under the treatment light | Focused, unhurried dentistry | Treatments opener / portrait hero |
| 6 | https://images.pexels.com/photos/3845810/pexels-photo-3845810.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Smiling man seated in a dental chair talking with a dental professional | Questions welcome, always | Warm consultation band; grade down the red accents |

## 2 · TREATMENTS (13)

| # | Image (HEAD 200 ✓) | Orient. | Alt text | Generic caption | Use |
|---|---|---|---|---|---|
| 7 | https://images.pexels.com/photos/3845712/pexels-photo-3845712.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Dental professional performing a cleaning on a reclined person in a dental chair | Professional cleaning & polishing | Cleaning / scaling card |
| 8 | https://images.pexels.com/photos/4269362/pexels-photo-4269362.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Dental implant components, instruments and a jaw model arranged on a pale green surface | Implants, planned precisely | Dental implants card |
| 9 | https://images.pexels.com/photos/6502306/pexels-photo-6502306.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Educational model showing a dental implant set into a section of jaw | How an implant replaces a root | Implant explainer / guide inset |
| 10 | https://images.pexels.com/photos/5439183/pexels-photo-5439183.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Young woman with glasses laughing, showing orthodontic braces on her teeth | Braces, worn with confidence | Braces / orthodontics card (cool the warm grade) |
| 11 | https://images.pexels.com/photos/3845985/pexels-photo-3845985.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Hand holding a clear dental aligner up against a plain white background | Clear aligners, barely visible | Aligners card — minimal, premium |
| 12 | https://images.pexels.com/photos/10896051/pexels-photo-10896051.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Gloved hands holding a clear dental aligner | Aligner care, step by step | Aligners detail / FAQ inset |
| 13 | https://images.pexels.com/photos/5355890/pexels-photo-5355890.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Dental professional holding a tooth shade guide beside a smiling seated person | Shade-matched whitening | Teeth whitening card |
| 14 | https://images.pexels.com/photos/6812547/pexels-photo-6812547.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Close view of an in-chair whitening procedure with protective eyewear under a bright light | In-chair whitening, supervised | Whitening procedure — small card only, graphic close-up |
| 15 | https://images.pexels.com/photos/3881313/pexels-photo-3881313.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Two dental professionals treating a reclined person under the treatment light | Root canal therapy, gently done | Root canal / endodontics card |
| 16 | https://images.pexels.com/photos/4971514/pexels-photo-4971514.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Gloved hands holding a large tooth model while pointing to its inner structure | Crowns & restorations, explained | Crowns / restorative card |
| 17 | https://images.pexels.com/photos/7800561/pexels-photo-7800561.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Young girl in a lavender hoodie smiling broadly while seated in a blue dental chair | Kids' dentistry without fear | Kids dentistry card |
| 18 | https://images.pexels.com/photos/7800560/pexels-photo-7800560.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Dental professional examining a smiling young girl seated in a blue dental chair | A friendly first visit for children | Kids check-up detail |
| 19 | https://images.pexels.com/photos/4266933/pexels-photo-4266933.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Dental professional showing a panoramic dental X-ray on a tablet to a standing person | Digital X-rays, reviewed together | Diagnostics / consultation card |

## 3 · GALLERY — SPACES & DETAIL (8)

| # | Image (HEAD 200 ✓) | Orient. | Alt text | Generic caption | Use |
|---|---|---|---|---|---|
| 20 | https://images.pexels.com/photos/4269276/pexels-photo-4269276.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Modern dental chair and overhead light in a bright white treatment room | Treatment room detail | Gallery — spaces |
| 21 | https://images.pexels.com/photos/4269361/pexels-photo-4269361.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | White dental chair and unit in a bright room with a dark countertop and sinks | Bright, organised, sterile | Gallery — spaces |
| 22 | https://images.pexels.com/photos/6812479/pexels-photo-6812479.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Empty black dental chair centred in a clean modern treatment room | Ready for the next smile | Gallery — spaces (landscape) |
| 23 | https://images.pexels.com/photos/6812480/pexels-photo-6812480.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | White dental chair and overhead equipment in a treatment room with a wall clock | Every detail in place | Gallery — spaces |
| 24 | https://images.pexels.com/photos/6809634/pexels-photo-6809634.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Dental treatment room with a blue chair, stool and large window | Natural light, calm rooms | Gallery — spaces |
| 25 | https://images.pexels.com/photos/6627660/pexels-photo-6627660.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Sterilised dental instruments arranged on a stainless steel tray | Sterilised for every patient | Gallery — detail / sterilisation |
| 26 | https://images.pexels.com/photos/6812476/pexels-photo-6812476.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Row of dental handpieces hanging from a white dental unit | Precision instruments | Gallery — detail |
| 27 | https://images.pexels.com/photos/7800562/pexels-photo-7800562.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Flat-lay of dental instruments arranged on a pale blue surface | Tools of the craft | Gallery — detail / texture background |

## 4 · DOCTORS — GENERIC ONLY (6)

| # | Image (HEAD 200 ✓) | Orient. | Alt text | Generic caption | Use |
|---|---|---|---|---|---|
| 28 | https://images.pexels.com/photos/6627825/pexels-photo-6627825.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Dental professional in teal scrubs leaning on a dental chair in a bright room with glass-block windows | Meet the team | GENERIC team imagery — never caption with a real doctor's name |
| 29 | https://images.pexels.com/photos/4270090/pexels-photo-4270090.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Smiling dental professional in grey scrubs holding a clear aligner in gloved hands | Aligner expertise | GENERIC — aligners/team; never a named doctor |
| 30 | https://images.pexels.com/photos/6812449/pexels-photo-6812449.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Dental professional seated in a treatment room holding an open folder | Treatment plans, discussed openly | GENERIC — consultation; never a named doctor |
| 31 | https://images.pexels.com/photos/12917343/pexels-photo-12917343.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Smiling dental professional in royal blue scrubs seated beside a blue dental chair | A friendly, familiar face | GENERIC — team; never a named doctor |
| 32 | https://images.pexels.com/photos/3952133/pexels-photo-3952133.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Dental professional in light blue scrubs smiling in a treatment room | Care with a smile | GENERIC — team; never a named doctor |
| 33 | https://images.pexels.com/photos/3884093/pexels-photo-3884093.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Dental team members in scrubs and masks standing in a treatment room | A team that works as one | GENERIC — team; never named doctors |

## 5 · SMILE / LIFESTYLE (7)

| # | Image (HEAD 200 ✓) | Orient. | Alt text | Generic caption | Use |
|---|---|---|---|---|---|
| 34 | https://images.pexels.com/photos/3762408/pexels-photo-3762408.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Close beauty portrait of a smiling woman with eyes closed, hand resting on her cheek, showing bright teeth | Smile with confidence | Smile-design inset / hero portrait panel |
| 35 | https://images.pexels.com/photos/6554598/pexels-photo-6554598.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Close portrait of a woman smiling with bright, even teeth | A natural, healthy smile | Smile gallery |
| 36 | https://images.pexels.com/photos/4928703/pexels-photo-4928703.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Young woman laughing with eyes closed against a light draped background | Laughter, unselfconscious | Smile gallery / testimonial-section backdrop (no fake quote attribution) |
| 37 | https://images.pexels.com/photos/1399288/pexels-photo-1399288.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Close portrait of a young woman with long brown hair smiling warmly | Everyday confidence | Smile gallery |
| 38 | https://images.pexels.com/photos/8727416/pexels-photo-8727416.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Studio portrait of an older woman with short platinum hair smiling broadly | Smiles at every age | Senior / dentures-adjacent lifestyle (not a result claim) |
| 39 | https://images.pexels.com/photos/6348688/pexels-photo-6348688.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Portrait of a man laughing with a wide bright smile against a dark background | Joy, up close | Dark cinematic smile card — pairs with dark sections |
| 40 | https://images.pexels.com/photos/5103914/pexels-photo-5103914.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Family of four smiling together on a couch at home | Family dentistry, one roof | Family section |

## 6 · GUIDES / EDUCATION (4)

| # | Image (HEAD 200 ✓) | Orient. | Alt text | Generic caption | Use |
|---|---|---|---|---|---|
| 41 | https://images.pexels.com/photos/4266945/pexels-photo-4266945.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Hands holding a tablet displaying a panoramic dental X-ray | Reading your X-ray together | Guide: what X-rays show |
| 42 | https://images.pexels.com/photos/6629416/pexels-photo-6629416.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Hands opening a drawer of organised endodontic instruments | Inside the operatory | Guide: sterilisation & safety |
| 43 | https://images.pexels.com/photos/6627666/pexels-photo-6627666.jpeg?auto=compress&cs=tinysrgb&w=1600 | Portrait | Dental handpieces mounted on a unit with a monitor in the background | Modern dental technology | Guide: technology at the clinic (generic) |
| 44 | https://images.pexels.com/photos/5355731/pexels-photo-5355731.jpeg?auto=compress&cs=tinysrgb&w=1600 | Landscape | Gloved hands pointing at a dental X-ray displayed on a tablet | Your scan, explained clearly | Guide: digital diagnostics |

## Verification log
- Method: `curl -s -I -A 'Mozilla/5.0' -H 'Referer: https://example.com/' <url>` per image (hotlink-realistic probe), plus thumbnail download + visual contact-sheet inspection of all 44 final frames.
- Result: **44/44 → 200 image/jpeg**. Replaced after visual QA: 2688505→5439183, 6502544→7800560, 6627836→4270090, 6528776→6627666 (replacements also HEAD 200 + visually checked).
- Total delivered: **44 images** (hero 6 · treatments 13 · gallery 8 · doctors-generic 6 · smile 7 · guides 4).
