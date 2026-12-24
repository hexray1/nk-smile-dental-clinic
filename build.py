#!/usr/bin/env python3
import os, re, json, html, shutil
ROOT=os.path.dirname(os.path.abspath(__file__)); LANES=os.path.join(ROOT,'lanes')
def read(p):
    with open(os.path.join(LANES,p),encoding='utf-8') as f: return f.read()
# Lane46 content-accuracy: imported fragments carry unverified/absolute claims;
# sanitise at build time so generated pages stay truthful (names/hours/rating only).
_CLEAN=[
 ('Painless Root Canal','Root Canal Treatment'),
 ('Est. 2005 — Triplicane','Signboard: Since 2005'),
 ('<span><span data-nk6-since="2005">21</span> years in Triplicane</span>','<span>On the clinic signboard</span>'),
 ('10 AM–1 PM · 5:30–10 PM<br>Sunday 10 AM–1 PM','Mon–Sat 10 AM–1 PM · 5:30–10 PM<br>Sunday 10 AM–1 PM only'),
 # nav: unverified treatments must say confirm-on-call, not imply offered
 ('Crowns &amp; Bridges</a><span>Fixed, no-surgery options</span>','Crowns &amp; Bridges</a><span>Confirm availability on call</span>'),
 ('<span>Fixed, no-surgery options</span>','<span>Confirm availability on call</span>'),
 ('<span>Comfortable full-arch care</span>','<span>Confirm availability on call</span>'),
 ('<span>Examination &amp; honest plan</span>','<span>Confirm availability on call</span>'),
 ('<span>Bleeding-gum treatment</span>','<span>Confirm availability on call</span>'),
 ('<span>Gentle removal, clear aftercare</span>','<span>Confirm availability on call</span>'),
 ('<span>Patient, friendly visits</span>','<span>Confirm availability on call</span>'),
 ('<span>After a suitability check</span>','<span>Confirm availability on call</span>'),
 # tools.js claims
 ('{ id: "painless", title: "Painless treatment"','{ id: "gentle", title: "Gentle, pain-conscious treatment"'),
 ("they came in nervous and the treatment didn't hurt","they came in nervous and the treatment felt gentle"),
 ('means: "Numbing before work begins, a gentle pace, and you can signal to pause anytime. Tell us on the call if you\'re anxious — it changes how we plan your visit."',
  'means: "Reviewers describe gentle, pain-conscious care. Tell us on the call if you\'re anxious and ask how comfort is managed for your treatment."'),
 ('means: "Sterilised instruments and fresh disposables are the baseline you should expect — see the gallery, or visit during clinic hours and look for yourself."',
  'means: "Cleanliness is praised across reviews. Gallery imagery is illustrative — visit during clinic hours and look for yourself."'),
 ('"in-person examination (and an X-ray if needed) — this tool doesn\'t diagnose."',
  '"in-person examination (and an X-ray if needed) — this tool doesn\'t diagnose. Availability of each option is confirmed on call."'),
 ('{ q: "Can I pay in parts / is EMI available?"','{ q: "Can I pay in parts?"'),
 ('range, EMI or discount claim in this file.','range or payment claim in this file.'),
 ('Relative complexity ONLY. No rupee figure, no range, no EMI promise.','Relative complexity ONLY. No price figure, no range, no payment promise.'),
 ('kw: "dentist chennai dental clinic near me best"','kw: "dentist chennai dental clinic near me"'),
 ('kw: "pain nerve infection rct single visit"','kw: "pain nerve infection rct"'),
 ('kw: "missing tooth replacement permanent screw"','kw: "missing tooth replacement"'),
 ('kw: "crooked teeth straighten orthodontics invisible", sum: "Straighten teeth at any age."','kw: "crooked teeth straighten orthodontics", sum: "Straighten teeth — assessment decides suitability."'),
 ('sum: "Remove tartar, stop bleeding gums, freshen breath."','sum: "Remove tartar and help bleeding gums; fresher breath."'),
 ('sum: "Brighten stained or yellow teeth safely."','sum: "Brighten stained teeth after a suitability check — confirm availability on call."'),
 ('sum: "See the clinic before you visit."','sum: "Illustrative imagery of modern dental care settings."'),
 ('kw: "rating stars feedback painless affordable honest"','kw: "rating stars feedback gentle affordable honest"'),
 ('"Keep 30–60 minutes free; first visits include examination and explanation"','"Keep 30–60 minutes free; allow time for examination and explanation"'),
]
def clean(t):
    for a,b in _CLEAN: t=t.replace(a,b)
    return t
PHONE='098408 62273'; TEL='tel:+919840862273'; MAPS='https://maps.app.goo.gl/Tme8H7qDBXToiiuG6'
BASE='https://nk-smile-dental-clinic.vercel.app'
ADDR='No 21/2, Triplicane High Rd, Anna Salai, Triplicane, Chennai, Tamil Nadu 600005'
HOURS='Mon–Sat 10 AM–1 PM & 5:30–10 PM · Sun 10 AM–1 PM'
TAMIL='நிக் ஸ்மைல் அண்ட் ப்ரோஃபைல் டெண்ட்டா கிளினிக் & ஆர்த்தோடோன்டிக் சென்டர்'
imgs=re.findall(r'https://images\.pexels\.com/photos/\d+/[^ )\|\]]+',read('lane10-visuals.md'))
imgs=list(dict.fromkeys(imgs))
def img(i,w=1200): return imgs[i%len(imgs)].replace('w=1600',f'w={w}')
def imgset(i,widths,aspect=(4,3)):
    base=imgs[i%len(imgs)].split('?')[0]
    def u(w): return f"{base}?auto=compress&cs=tinysrgb&fit=crop&w={w}&h={round(w*aspect[1]/aspect[0])}&q=75"
    return u(widths[-1]),', '.join(f"{u(w)} {w}w" for w in widths)
# assets
os.makedirs(os.path.join(ROOT,'assets'),exist_ok=True)
css='\n'.join(read(f) for f in ['tokens.css','lane02-hero.css','lane03.css','lane04-motion.css','lane05-micro.css'])
css=re.sub(r'transition:[^;}]*(height|width|padding-left)[^;}]*[;}]','transition:transform .5s cubic-bezier(.16,1,.3,1),opacity .5s ease;',css)
# Gradient cap REMOVED (Sir 24 Dec: colour gradient maximum) — gradients + glass ship in full.
css+='\n@media(max-width:768px){.card,.tool{backdrop-filter:none;-webkit-backdrop-filter:none}}\n'
# Post-BASE_CSS layer (appended after BASE_CSS below, wins cascade):
# gradient system + type + hero + motion + nav + mobile + a11y/icons.
EXTRA_CSS='\n'.join(read(f) for f in ['lane09-gradient.css','lane10-type.css','lane11-hero.css','lane12-motion.css','lane13-nav.css','lane14-mobile.css','lane15-a11y.css'])
BASE_CSS=r'''
*{box-sizing:border-box}html{scroll-behavior:smooth}html,body{overflow-x:clip;max-width:100%}
body{margin:0;background:var(--pearl-50);color:var(--ink-950);font-family:"Inter Tight","Manrope","Noto Sans Tamil",system-ui,sans-serif;line-height:1.65;-webkit-font-smoothing:antialiased}
img{max-width:100%;height:auto;display:block;filter:saturate(.94) contrast(1.04)}
a{color:inherit}.wrap{width:min(1440px,100% - clamp(40px,8vw,128px));margin-inline:auto}
.sec{padding:clamp(72px,10vw,150px) 0;position:relative}.sec-dark{background:var(--grad-mesh-dark,#050A18);color:var(--pearl-50)}
.kicker{font-family:"IBM Plex Mono",monospace;font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--teal-600);display:flex;gap:14px;align-items:center}
.kicker:before{content:"";width:44px;height:1px;background:var(--brass-500)}
h1,h2,h3{font-family:Fraunces,Georgia,serif;font-weight:400;line-height:1.04;margin:.35em 0 .5em;letter-spacing:-.01em}
h2{font-size:clamp(38px,5.6vw,76px)}h2 em,h1 em{font-style:italic;color:var(--teal-600)} .sec-dark h2 em{color:#2ee6c8}
h3{font-size:clamp(24px,2.6vw,34px)}.lead{font-size:clamp(17px,1.6vw,21px);color:var(--ink-500);max-width:68ch}.sec-dark .lead{color:#a9c2c8}
.grid{display:grid;gap:clamp(16px,2.4vw,30px)}.g2{grid-template-columns:repeat(2,1fr)}.g3{grid-template-columns:repeat(3,1fr)}.g4{grid-template-columns:repeat(4,1fr)}
.card{background:#fff;border:1px solid var(--pearl-line);border-radius:26px;padding:clamp(22px,3vw,38px);box-shadow:0 24px 60px rgba(7,20,24,.07)}
.sec-dark .card{background:rgba(255,255,255,.045);border-color:rgba(247,244,236,.14);color:var(--pearl-50)}
.card p{color:var(--ink-500)}.sec-dark .card p{color:#a9c2c8}
.btn{display:inline-flex;align-items:center;gap:10px;min-height:52px;padding:14px 28px;border-radius:999px;background:var(--grad-btn,linear-gradient(92deg,#075E63,#0E7490,#6D28D9));background-size:160% 100%;color:#fff;text-decoration:none;font-weight:700;border:1px solid transparent;box-shadow:0 18px 40px -14px rgba(109,40,217,.55)} .btn:hover{background-position:100% 0}
.btn-ghost{background:transparent;color:inherit;border-color:currentColor}
.chip{display:inline-flex;padding:7px 14px;border:1px solid var(--pearl-line);border-radius:999px;font-size:13px;font-weight:600;background:#fff}
.stat b{font-family:Fraunces,serif;font-size:clamp(44px,5vw,72px);font-weight:400;display:block;line-height:1}
.page-hero{background:var(--grad-mesh-dark,#050A18);color:var(--pearl-50);padding:clamp(150px,18vw,220px) 0 clamp(70px,9vw,120px);position:relative;overflow:hidden}
.page-hero h1{font-size:clamp(46px,8vw,112px);max-width:12ch}.page-hero .lead{color:#a9c2c8}
.page-hero img.ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.34}
.page-hero .wrap{position:relative;z-index:2}
.treat-card{overflow:hidden;padding:0}.treat-card img{aspect-ratio:4/3;object-fit:cover;width:100%}.treat-card .in{padding:26px}
.num{font-family:"IBM Plex Mono",monospace;color:var(--brass-500);letter-spacing:.2em;font-size:12px}
.bar-row{display:grid;grid-template-columns:44px 1fr 70px;gap:14px;align-items:center;margin:12px 0}
.bar{height:12px;background:var(--pearl-200);border-radius:99px;overflow:hidden}.bar i{display:block;height:100%;background:var(--teal-600);border-radius:99px;transform-origin:left}
.gallery{columns:3;column-gap:18px}.nk-tile{break-inside:avoid;margin:0 0 18px;border-radius:22px;overflow:hidden;position:relative;cursor:pointer;border:0;padding:0;width:100%;background:none;text-align:left}
.nk-tile img{width:100%}.nk-tile figcaption{position:absolute;left:14px;bottom:14px;background:rgba(7,20,24,.72);color:#fff;padding:8px 14px;border-radius:999px;font-size:13px;backdrop-filter:blur(10px)}
.filters{display:flex;flex-wrap:wrap;gap:10px;margin:28px 0}.nk-filter{min-height:48px;padding:10px 20px;border-radius:999px;border:1px solid var(--pearl-line);background:#fff;font-weight:700;cursor:pointer}
.faq-item{border-bottom:1px solid var(--pearl-line)}.faq-q{width:100%;text-align:left;background:none;border:0;padding:24px 4px;font:inherit;font-weight:700;font-size:18px;cursor:pointer;display:flex;justify-content:space-between;gap:20px;min-height:52px}
.faq-a{display:none;padding:0 4px 26px;color:var(--ink-500);max-width:75ch}.faq-item.open .faq-a{display:block}
input,select,textarea{width:100%;min-height:52px;padding:13px 16px;border:1px solid var(--pearl-line);border-radius:16px;font:inherit;background:#fff;margin:6px 0 16px}
label{font-weight:700;font-size:14px}
.tool{background:#fff;border:1px solid var(--pearl-line);border-radius:28px;padding:clamp(24px,3.4vw,44px);box-shadow:0 24px 60px rgba(7,20,24,.07)}
.nk-option{display:block;width:100%;text-align:left;min-height:52px;padding:14px 18px;margin:8px 0;border:1px solid var(--pearl-line);border-radius:16px;background:var(--pearl-50);font:inherit;cursor:pointer}
footer{background:var(--grad-mesh-dark,#050A18);color:var(--pearl-50);padding:90px 0 130px}footer a{color:#a9c2c8;text-decoration:none;display:block;padding:5px 0}
.foot-word{font-family:Fraunces,serif;font-size:clamp(52px,11vw,160px);line-height:.95;letter-spacing:-.02em}
table{width:100%;border-collapse:collapse}td,th{padding:16px;border-bottom:1px solid var(--pearl-line);text-align:left}
.steps{counter-reset:s}.step{display:grid;grid-template-columns:64px 1fr;gap:20px;padding:26px 0;border-bottom:1px solid var(--pearl-line)}
.step b{font-family:Fraunces,serif;font-size:40px;color:var(--teal-600);font-weight:400}
.rail{display:flex;gap:20px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:18px}.rail>*{min-width:min(420px,86vw);scroll-snap-align:start}
@media(max-width:1024px){.g4{grid-template-columns:repeat(2,1fr)}.g3{grid-template-columns:repeat(2,1fr)}.gallery{columns:2}}
@media(max-width:640px){.g2,.g3,.g4{grid-template-columns:1fr}.gallery{columns:1}.wrap{width:calc(100% - 40px)}h2{font-size:clamp(34px,10vw,48px)}}
@media(prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
'''
with open(os.path.join(ROOT,'assets/site.css'),'w') as f:f.write(css+'\n'+BASE_CSS+'\n'+EXTRA_CSS)
js='\n'.join(read(f) for f in ['lane02-hero.js','lane03.js','lane04-motion.js','lane05-micro.js'])
with open(os.path.join(ROOT,'assets/site.js'),'w') as f:f.write(js+'\n;document.querySelectorAll(".faq-q").forEach(b=>b.addEventListener("click",()=>{const i=b.parentElement,o=i.classList.contains("open");document.querySelectorAll(".faq-item.open").forEach(x=>x.classList.remove("open"));if(!o)i.classList.add("open");b.setAttribute("aria-expanded",String(!o))}));\n')
open(os.path.join(ROOT,'assets/tools.js'),'w',encoding='utf-8').write(clean(read('lane08-tools.js')))
shutil.copy(os.path.join(LANES,'icons.svg'),os.path.join(ROOT,'assets/icons.svg'))
SPRITE=read('icons-sprite.svg')
shutil.copy(os.path.join(LANES,'favicon.svg'),os.path.join(ROOT,'favicon.svg'))
# nav fragment: body content before demo
_chrome=clean(read('lane03-nav.html'))
nav=_chrome.split('<!--NAV-->')[1].split('<!--/NAV-->')[0]
FOOTER_FRAG=_chrome.split('<!--FOOTER-->')[1].split('<!--/FOOTER-->')[0]
hero=clean(read('lane02-hero.html')); hero=hero[hero.index('<section class="nk6-hero"'):]
SCHEMA={"@context":"https://schema.org","@type":"Dentist","@id":BASE+"/#dentist","url":BASE+"/","name":"NK Smile and Profile Dental Clinic & Orthodontic Center","telephone":"+91-98408-62273","address":{"@type":"PostalAddress","streetAddress":"No 21/2, Triplicane High Rd, Anna Salai, Triplicane","addressLocality":"Chennai","addressRegion":"Tamil Nadu","postalCode":"600005","addressCountry":"IN"},"geo":{"@type":"GeoCoordinates","latitude":13.0640113,"longitude":80.2741105},"hasMap":MAPS,"openingHoursSpecification":[{"@type":"OpeningHoursSpecification","dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],"opens":"10:00","closes":"13:00"},{"@type":"OpeningHoursSpecification","dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],"opens":"17:30","closes":"22:00"},{"@type":"OpeningHoursSpecification","dayOfWeek":"Sunday","opens":"10:00","closes":"13:00"}]}
def crumb_ld(trail):
    return '<script type="application/ld+json">'+json.dumps({"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i+1,"name":n,**({"item":BASE+"/"+p} if p is not None else {})} for i,(n,p) in enumerate(trail)]})+'</script>'
def rel(depth): return '../'*depth
def shell(title,desc,path,body,depth=0,extra_js='',noindex=False,og_type='website',extra_ld='',hero_im=0):
    r=rel(depth); canon=f"{BASE}/{path}" if path!='index.html' else BASE+'/'
    n=nav.replace('{{R}}',r).replace('{{MAPS}}',MAPS)
    t=html.escape(title); d=html.escape(desc); og_img=BASE+'/assets/og-cover.jpg'
    robots='<meta name="robots" content="noindex">' if noindex else '<meta name="robots" content="index,follow,max-image-preview:large">'
    _hs,_hset=imgset(hero_im,[640,960,1280,1600],(16,10))
    preload='' if path=='index.html' else f'<link rel="preload" as="image" fetchpriority="high" imagesrcset="{_hset}" imagesizes="100vw">'
    if path=='index.html':
        preload='<link rel="preload" as="image" fetchpriority="high" imagesrcset="https://images.pexels.com/photos/6812453/pexels-photo-6812453.jpeg?auto=compress&cs=tinysrgb&w=800 800w, https://images.pexels.com/photos/6812453/pexels-photo-6812453.jpeg?auto=compress&cs=tinysrgb&w=1600 1600w, https://images.pexels.com/photos/6812453/pexels-photo-6812453.jpeg?auto=compress&cs=tinysrgb&w=2400 2400w" imagesizes="100vw">'
    ld='' if noindex else f'<script type="application/ld+json">{json.dumps(SCHEMA)}</script>{extra_ld}'
    return f'''<!DOCTYPE html><html lang="en-IN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{t}</title><meta name="description" content="{d}">{robots}
<link rel="canonical" href="{canon}">
<meta property="og:type" content="{og_type}"><meta property="og:site_name" content="NK Smile and Profile Dental Clinic &amp; Orthodontic Center"><meta property="og:locale" content="en_IN">
<meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:url" content="{canon}">
<meta property="og:image" content="{og_img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="NK Smile and Profile Dental Clinic and Orthodontic Center, Triplicane, Chennai">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{t}"><meta name="twitter:description" content="{d}"><meta name="twitter:image" content="{og_img}">
<link rel="icon" href="{r}favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="{r}assets/icon-192.png"><link rel="manifest" href="{r}manifest.webmanifest"><meta name="theme-color" content="#050A18">
<link rel="preconnect" href="https://images.pexels.com"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>{preload}
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..600&family=IBM+Plex+Mono:wght@400;500&family=Inter+Tight:wght@400..800&family=Noto+Sans+Tamil:wght@400..700&family=Noto+Serif+Tamil:wght@400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{r}assets/site.css"><script>try{{if(sessionStorage.getItem('nk-preloaded'))document.documentElement.classList.add('nk-seen')}}catch(e){{}}</script>
{ld}<noscript><style>.nk-preloader,#nkPreloader{{display:none!important}}</style></noscript></head><body><a class="nk-skip" href="#main">Skip to main content</a>{SPRITE}{n}<main id="main" tabindex="-1">{body}</main>{footer(r)}
<script src="{r}assets/site.js" defer></script>{extra_js}</body></html>'''
def footer(r):
    return FOOTER_FRAG.replace('{{R}}',r).replace('{{MAPS}}',MAPS)
def page_hero(kicker,title,lead,im=0):
    _src,_set=imgset(im,[640,960,1280,1600],(16,10))
    return f'''<section class="page-hero"><img class="ph" src="{_src}" srcset="{_set}" sizes="100vw" alt="" width="1600" height="1000" fetchpriority="high" decoding="async"><div class="wrap"><p class="kicker">{kicker}</p><h1>{title}</h1><p class="lead">{lead}</p><p><a class="btn" data-magnetic href="{TEL}">Call {PHONE}</a> <a class="btn btn-ghost" href="{MAPS}" target="_blank" rel="noopener">Directions</a></p><p>★★★★★ <b>5.0</b> · 308 Google reviews · {HOURS}</p></div></section>'''
def cta():
    return f'''<section class="sec sec-dark"><div class="wrap"><p class="kicker">Your visit</p><h2>One call. <em>Everything explained.</em></h2><p class="lead">Tell us what is troubling you. We will explain your options calmly — morning and evening sessions, six days a week, Sunday mornings too.</p><p><a class="btn" data-magnetic href="{TEL}">Call {PHONE}</a> <a class="btn btn-ghost" href="{MAPS}" target="_blank" rel="noopener">Get Directions</a></p></div></section>'''
pages={}
TREAT=[
('root-canal','Root Canal Treatment',True,'root-canal','Save a painful or deeply infected tooth instead of losing it.','Deep decay, lingering sensitivity, pain on biting, or a pimple on the gum can mean the nerve inside is inflamed or infected.',['Examination and X-ray discussion','Comfort first — anaesthesia and a calm pace','Cleaning and shaping the canals','Sealing and planning the final restoration'],'Avoid chewing hard food on the tooth until the final crown or filling is placed, and call if pain or swelling increases.'),
('dental-implants','Dental Implants',True,'implant','A fixed replacement for a missing tooth that lets you eat and smile with confidence.','A gap affects chewing, speech and neighbouring teeth, which can drift into the space over time.',['Assessment of bone, gums and bite','Planning the implant position','Placement and healing period','Crown fitting and bite adjustment'],'Soft food while healing, gentle brushing, and review visits as advised.'),
('cleaning-and-scaling','Cleaning & Scaling',True,'cleaning','Professional removal of plaque and tartar for healthier gums and a fresher smile.','Bleeding gums, bad breath, visible tartar or stains are common reasons patients book a cleaning.',['Gum and tartar assessment','Ultrasonic scaling','Polishing','Home-care guidance'],'Mild sensitivity can occur briefly. Brush twice daily and clean between teeth.'),
('crowns','Dental Crowns',True,'crown','A protective cap that restores strength and shape to a weakened tooth.','After root canal, a large filling, a crack, or heavy wear, a crown protects what remains.',['Tooth preparation and shade discussion','Impression or scan','Temporary protection if needed','Final crown fit and bite check'],'Tell the clinic if the bite feels high or the crown feels loose — fit can be checked and adjusted.'),
('fillings','Tooth Fillings',True,'filling','Repair decay or small fractures and restore the natural shape of the tooth.','Sensitivity to sweets, a visible hole, or food catching between teeth may signal decay.',['Decay assessment','Comfort and isolation','Tooth-coloured restoration','Bite polish'],'Avoid very hard food on a fresh large filling for the first day.'),
('orthodontics','Orthodontics & Braces',True,'braces','Straighten teeth and correct the bite with planned, monitored tooth movement.','Crowding, gaps, protrusion or bite problems can affect cleaning, chewing and confidence.',['Smile and bite assessment','Records and treatment plan discussion','Braces placement','Regular adjustments and reviews'],'Keep appointments, clean carefully around brackets, and avoid sticky hard foods.'),
('dental-checkup','Dental Check-up',False,'scan','A complete examination of teeth, gums and bite — the starting point for honest guidance.','Pain, sensitivity, bleeding gums, or simply not having had a check-up in a while.',['History and concerns','Teeth and gum examination','X-ray discussion if needed','Clear plan and estimate guidance'],'Bring previous reports or X-rays if you have them.'),
('crowns-and-bridges','Crowns & Bridges',False,'bridge','Replace or protect teeth with fixed restorations supported by neighbouring teeth.','A missing tooth between two healthy teeth may be bridged without surgery.',['Assessment of support teeth','Preparation and impressions','Temporary bridge if needed','Final fit and bite check'],'Clean under the bridge daily with floss threaders or brushes as advised.'),
('tooth-extraction','Tooth Extraction',False,'extraction','Gentle removal when a tooth cannot be saved, with clear aftercare.','Severe decay, fracture, infection or crowding sometimes makes removal the safest option.',['Assessment and X-ray discussion','Anaesthesia and comfort','Gentle removal','Aftercare instructions'],'Bite on gauze as advised, avoid spitting forcefully, and call for persistent bleeding or swelling.'),
('kids-dentistry','Kids Dentistry',False,'pediatric','Patient, friendly dental care that helps children relax in the chair.','First visits, cavities, milk-tooth problems, or habits affecting developing teeth.',['Friendly introduction','Gentle examination','Treatment discussion with parent','Prevention guidance'],'Brush twice daily with age-appropriate fluoride toothpaste as advised.'),
('teeth-whitening','Teeth Whitening',False,'whitening','Brighten stained teeth after a check-up confirms it is suitable for you.','Tea, coffee, tobacco and age can dull enamel over time.',['Suitability check','Shade discussion','Whitening procedure','Maintenance guidance'],'Avoid strongly coloured food and drink immediately after as advised.'),
('gum-care','Gum Care',False,'gum-care','Treat bleeding, swollen or receding gums before they threaten teeth.','Bleeding on brushing is an early warning sign, not something to ignore.',['Gum assessment','Cleaning and root surface care','Home-care coaching','Review of healing'],'Daily interdental cleaning matters as much as the clinic visit.'),
('dentures','Dentures',False,'denture','Removable replacements that restore eating, speaking and smiling comfort.','Multiple missing teeth affect nutrition, speech and facial support.',['Mouth assessment','Impressions and bite records','Trial fitting','Final denture and adjustments'],'Remove and clean dentures daily; return for sore-spot adjustments.'),
('aligners','Clear Aligners',False,'aligner','Discreet, removable trays that straighten teeth in planned stages.','Mild to moderate crowding or gaps where removable treatment suits your lifestyle.',['Suitability assessment','Digital plan discussion','Tray sequence','Reviews and refinements'],'Wear trays as directed and keep them clean and safe when eating.'),
]
def treat_cards(r='',limit=None):
    out=''
    for i,(slug,name,ver,icon,desc,_,_,_) in enumerate(TREAT[:limit]):
        badge='Mentioned in patient reviews' if ver else 'Confirm on call'
        _src,_set=imgset(i+6,[480,720,900])
        out+=f'''<article class="card treat-card nk-lift"><img src="{_src}" srcset="{_set}" sizes="(max-width:640px) 92vw,(max-width:1024px) 46vw,400px" alt="" width="900" height="675" loading="lazy" decoding="async"><div class="in"><p class="num">0{i+1} · {badge.upper()}</p><svg class="nk42 nk42--lg" aria-hidden="true"><use href="#{slug}-grad"/></svg><h3>{name}</h3><p>{desc}</p><a href="{r}treatments/{slug}.html"><b>Explore {name} →</b></a></div></article>'''
    return out
# HOME
home=hero+f'''
<section class="sec"><div class="wrap"><p class="kicker">01 — Vanakkam, Triplicane</p><h2>Gentle dentistry. <em>Clear answers.</em></h2><p class="lead">Patients describe NK Smile with the same words again and again: gentle, pain-conscious care, explanations they actually understand, a kind doctor, clean surroundings and honest, affordable guidance — in the heart of Triplicane, Chennai.</p>
<div class="grid g4" style="margin-top:50px">
<div class="card stat"><b><span data-counter="5.0" data-decimals="1">5.0</span>★</b><p>Google rating</p></div>
<div class="card stat"><b><span data-counter="308">308</span></b><p>Patient reviews</p></div>
<div class="card stat"><b><span data-counter="303">303</span></b><p>Five-star reviews</p></div>
<div class="card stat"><b>2005</b><p>On the clinic signboard</p></div></div></div></section>
<section class="sec sec-dark" id="treatments"><div class="wrap"><p class="kicker">02 — Treatments</p><h2>Care patients <em>talk about.</em></h2><p class="lead">Root canal, crowns, fillings, cleaning, implants and orthodontics are the treatments patients mention in reviews. Anything else — call and confirm.</p><div class="rail" style="margin-top:44px">{treat_cards(limit=8)}</div><p><a class="btn" href="treatments.html">All treatments</a></p></div></section>
<section class="sec"><div class="wrap"><p class="kicker">03 — Why NK Smile</p><h2>Why Chennai <em>relaxes here.</em></h2><div class="grid g3">
''' + ''.join(f'<article class="card nk-lift"><p class="num">0{i+1}</p><h3>{t}</h3><p>{d}</p></article>' for i,(t,d) in enumerate([
('Gentle, pain-conscious','The theme patients repeat most — careful, unhurried treatment that helps ease fear of dentistry.'),
('Clear explanations','Options explained in plain language before treatment begins, so you decide with confidence.'),
('A kind doctor','Dr Naveed Ahmed is thanked by name again and again for patience and kindness.'),
('Clean & hygienic','Cleanliness is praised consistently across 308 Google reviews.'),
('Honest, affordable guidance','Patients describe costs as reasonable. Your exact estimate is confirmed after examination.'),
('Morning + evening sessions','Mon–Sat 10 AM–1 PM and 5:30–10 PM, Sunday mornings — timings that fit real life.')])) + f'''
</div></div></section>
<section class="sec"><div class="wrap grid g2" style="align-items:center"><div><p class="kicker">04 — Doctors</p><h2>The names patients <em>thank by name.</em></h2><p class="lead">Dr V.K. Shakeel Ahmed and Dr V.K. Naveed Ahmed — the doctors on the clinic signboard at Triplicane High Road.</p><p><a class="btn" href="doctors.html">Meet the doctors</a></p></div><img src="{img(20,1200)}" alt="Illustrative image of a dentist consulting with a patient" width="1200" height="900" loading="lazy" decoding="async" style="border-radius:30px;aspect-ratio:4/3;object-fit:cover"></div></section>
<section class="sec sec-dark"><div class="wrap"><p class="kicker">05 — Reviews</p><h2>Rated <em>5.0</em> by reviewers.</h2><div id="nk-breakdown"></div><p class="lead">303 five-star, 3 four-star, 1 three-star, 0 two-star, 1 one-star — the full picture, never hidden.</p><p><a class="btn" href="reviews.html">Read the review story</a> <a class="btn btn-ghost" href="{MAPS}" target="_blank" rel="noopener">Google Maps</a></p></div></section>
<section class="sec"><div class="wrap"><p class="kicker">06 — Gallery</p><h2>Calm rooms. <em>Careful hands.</em></h2><div class="grid g3">''' + ''.join(f'<img src="{img(i+24,900)}" alt="Modern dental care setting" width="900" height="675" loading="lazy" decoding="async" style="border-radius:24px;aspect-ratio:4/3;object-fit:cover">' for i in range(3)) + f'''</div><p style="margin-top:28px"><a class="btn" href="gallery.html">Open gallery</a></p></div></section>
''' + cta()
pages['index.html']=shell('NK Smile Dental Clinic, Triplicane Chennai | 5.0★ 308 Reviews','NK Smile and Profile Dental Clinic & Orthodontic Center, Triplicane, Chennai. Rated 5.0 from 308 Google reviews. Call 098408 62273.','index.html',home,extra_js='<script src="assets/tools.js" defer></script><script>window.addEventListener("load",()=>window.NKTools&&NKTools.initAll())</script>')
# ABOUT
about=page_hero('01 — About','A neighbourhood clinic, <em>since 2005 on the signboard.</em>','NK Smile and Profile Dental Clinic & Orthodontic Center sits on Triplicane High Road, Anna Salai, Triplicane, Chennai.',2)+f'''
<section class="sec"><div class="wrap grid g2"><div><p class="kicker">Our story</p><h2>Bayam vendam. <em>No fear needed.</em></h2><p class="lead">The signboard says Since 2005. The reviews say the rest: gentle, pain-conscious treatment, clear explanations, a kind and patient doctor, clean surroundings and reasonable cost — repeated across 308 Google reviews with a 5.0 rating.</p><p class="lead">Morning and evening sessions six days a week, Sunday mornings too — timed around work, school and family life.</p></div><img src="{img(3,1200)}" alt="Illustrative image of a modern dental treatment room" width="1200" height="900" loading="lazy" decoding="async" style="border-radius:30px;aspect-ratio:4/3;object-fit:cover"></div></section>
<section class="sec sec-dark"><div class="wrap"><p class="kicker">First visit</p><h2>Three calm <em>steps.</em></h2><div class="steps">
<div class="step"><b>1</b><div><h3>Call</h3><p>{PHONE} — morning or evening session, tell us your concern.</p></div></div>
<div class="step"><b>2</b><div><h3>Understand</h3><p>Examination and options explained clearly, estimate guidance before treatment.</p></div></div>
<div class="step"><b>3</b><div><h3>Smile</h3><p>Gentle treatment at a pace you are comfortable with.</p></div></div></div></div></section>'''+cta()
pages['about.html']=shell('About | NK Smile Dental Clinic Chennai','About NK Smile and Profile Dental Clinic & Orthodontic Center, Triplicane, Chennai. Since 2005 on the signboard, rated 5.0 from 308 reviews.','about.html',about)
# TREATMENTS HUB + PAGES
hub=page_hero('01 — Treatments','Dental care, <em>explained clearly.</em>','Six treatments patients mention in reviews, plus more to confirm on call. No prices online — your estimate is confirmed after examination, honestly.',5)+f'<section class="sec"><div class="wrap"><div class="grid g3">{treat_cards()}</div></div></section>'+cta()
pages['treatments.html']=shell('Treatments | NK Smile Dental Clinic Chennai','Root canal, implants, crowns, fillings, cleaning, orthodontics and more at NK Smile, Triplicane, Chennai. Call 098408 62273.','treatments.html',hub)
for i,(slug,name,ver,icon,desc,who,steps,after) in enumerate(TREAT):
    badge='Mentioned in patient reviews' if ver else 'Availability — confirm on call'
    body=page_hero(f'Treatment · {badge}',name.replace(' ',' <em>',1)+'</em>' if ' ' in name else name,desc,i+6)+f'''
<section class="sec"><div class="wrap grid g2"><div><p class="kicker">Who needs it</p><h2>Sound <em>familiar?</em></h2><p class="lead">{who}</p><p><span class="chip">{badge}</span> <span class="chip">Estimate after examination</span></p>{'' if ver else f'<p class="lead"><b>Availability is confirmed on call</b> — please call {PHONE} before visiting for this treatment.</p>'}</div>
<img src="{img(i+6,1200)}" alt="Illustrative image for {name}" width="1200" height="900" loading="lazy" decoding="async" style="border-radius:30px;aspect-ratio:4/3;object-fit:cover"></div></section>
<section class="sec sec-dark"><div class="wrap"><p class="kicker">How it works</p><h2>Step by <em>calm step.</em></h2><div class="steps">''' + ''.join(f'<div class="step"><b>{j+1}</b><div><h3>{s}</h3><p>Explained before we begin — ask anything, at any point.</p></div></div>' for j,s in enumerate(steps)) + f'''</div></div></section>
<section class="sec"><div class="wrap"><p class="kicker">Aftercare</p><h2>After your <em>visit.</em></h2><p class="lead">{after}</p>
<div class="faq-item"><button class="faq-q" aria-expanded="false">Will it hurt?<span>+</span></button><div class="faq-a">Patients repeatedly describe treatment here as gentle and pain-conscious. Comfort options for your case are explained before we start.</div></div>
<div class="faq-item"><button class="faq-q" aria-expanded="false">What will it cost?<span>+</span></button><div class="faq-a">Cost depends on your tooth and the plan you choose. Patients describe pricing as reasonable; your exact estimate is confirmed after examination — call {PHONE}.</div></div>
<div class="faq-item"><button class="faq-q" aria-expanded="false">How do I book?<span>+</span></button><div class="faq-a">Call {PHONE} in a morning (10–1) or evening (5:30–10) session, Mon–Sat, or Sunday morning. No online form, no waiting for a callback.</div></div>
</div></section>'''+cta()
    pages[f'treatments/{slug}.html']=shell(f'{name} in Triplicane, Chennai | NK Smile',(f'{desc} {name} at NK Smile, Triplicane, Chennai — rated 5.0 from 308 Google reviews. Call {PHONE}.' if ver else f'{desc} {name} at NK Smile, Triplicane, Chennai. Confirm availability on call {PHONE}.'),f'treatments/{slug}.html',body,depth=1,hero_im=i+6,extra_ld=crumb_ld([('Home',''),('Treatments','treatments.html'),(name,None)]))
# DOCTORS
docs=[('dr-vk-shakeel-ahmed','Dr V.K. Shakeel Ahmed','Named on the clinic signboard at Triplicane High Road.'),('dr-vk-naveed-ahmed','Dr V.K. Naveed Ahmed','Thanked by name again and again in patient reviews — for gentle treatment, clear explanations and kindness.')]
dcards=''.join(f'<article class="card nk-lift"><p class="num">{"".join(w[0] for w in n.replace("Dr ","").split())}</p><h3>{n}</h3><p>{d}</p><a href="doctors/{s}.html"><b>Profile →</b></a></article>' for s,n,d in docs)
pages['doctors.html']=shell('Doctors | NK Smile Dental Clinic Chennai','Meet Dr V.K. Shakeel Ahmed and Dr V.K. Naveed Ahmed at NK Smile, Triplicane, Chennai — gentle care rated 5.0 from 308 Google reviews. Call 098408 62273.','doctors.html',
page_hero('01 — Doctors','The names patients <em>thank by name.</em>','Two doctors on the signboard; one theme repeated in the reviews: gentle, clear, kind.',20)+f'<section class="sec"><div class="wrap"><div class="grid g2">{dcards}</div><p class="lead" style="margin-top:30px">Doctor details beyond the signboard and review mentions are confirmed directly with the clinic on call.</p></div></section>'+cta())
for s,n,d in docs:
    pages[f'doctors/{s}.html']=shell(f'{n} | NK Smile Chennai',f'{n} at NK Smile and Profile Dental Clinic & Orthodontic Center, Triplicane, Chennai. Call {PHONE}.',f'doctors/{s}.html',
    page_hero('Doctor profile',n,d,21)+f'<section class="sec"><div class="wrap"><p class="kicker">At NK Smile</p><h2>Care with <em>clarity.</em></h2><p class="lead">{d} Patients rate the clinic 5.0 across 308 Google reviews, praising gentle treatment, clear explanations, hygiene and reasonable cost.</p><p><a class="btn" href="{TEL}">Call {PHONE}</a></p></div></section>'+cta(),depth=1,hero_im=21,extra_ld=crumb_ld([('Home',''),('Doctors','doctors.html'),(n,None)]))
# GALLERY
cats=['Clinic','Treatment Rooms','Smiles','Care']
tiles=''.join(f'<figure class="nk-tile" data-cat="{cats[i%4]}" tabindex="0"><img src="{img(i+10,1000)}" alt="Illustrative modern dental care — {cats[i%4].lower()}" width="1000" height="750" loading="lazy" decoding="async"><figcaption>Illustrative · {cats[i%4]}</figcaption></figure>' for i in range(24))
pages['gallery.html']=shell('Gallery | NK Smile Dental Clinic Chennai','Illustrative imagery of modern dental care settings. NK Smile, Triplicane, Chennai is rated 5.0 from 308 Google reviews — call 098408 62273.','gallery.html',
page_hero('01 — Gallery','Calm rooms. <em>Careful hands.</em>','Cleanliness is praised in reviews. Imagery illustrates modern dental care and settings — visit Triplicane to experience the clinic in person.',24)+f'<section class="sec"><div class="wrap"><div class="filters" id="nk-gallery-filters"></div><div class="gallery" id="nk-gallery">{tiles}</div></div></section>'+cta(),
extra_js='<script src="assets/tools.js" defer></script><script>window.addEventListener("load",()=>window.NKTools&&NKTools.initAll())</script>')
# REVIEWS
pages['reviews.html']=shell('Reviews — 5.0 from 308 | NK Smile Chennai','NK Smile, Triplicane, Chennai is rated 5.0 from 308 Google reviews — 303 five-star. Read the full breakdown honestly, then call 098408 62273 to book.','reviews.html',
page_hero('01 — Reviews','5.0 stars. <em>308 reviews.</em>','Read them like we do — all of them. The full breakdown, never hidden.',30)+f'''<section class="sec"><div class="wrap"><div id="nk-breakdown"></div>
<p class="lead">One 3-star review mentioned crown fit. Our answer is simple: come back — fit can be checked and adjusted. That honesty is part of the care.</p>
<div class="grid g3" style="margin-top:40px">'''+''.join(f'<article class="card"><p class="num">THEME</p><h3>{t}</h3><p>{d}</p></article>' for t,d in [('Gentle & pain-conscious','The most repeated praise — treatment that feels calm, not frightening.'),('Clear explanations','Patients understand their options before treatment begins.'),('Kind doctor','Dr Naveed Ahmed thanked by name for patience and kindness.'),('Clean & hygienic','Cleanliness praised consistently across reviews.'),('Reasonable cost','Honest, affordable guidance; estimate confirmed after examination.'),('Easy sessions','Morning and evening timings that fit work and family life.')])+f'''</div><p style="margin-top:34px"><a class="btn" href="{MAPS}" target="_blank" rel="noopener">Read on Google Maps</a></p></div></section>'''+cta(),
extra_js='<script src="assets/tools.js" defer></script><script>window.addEventListener("load",()=>window.NKTools&&NKTools.initAll())</script>')
# SMILE TOOLS
tools_body=page_hero('01 — Smile Tools','Understand your teeth, <em>before you call.</em>','Treatment finder, smile assessment, symptom guide, appointment planner, cost guidance and search — calm, honest tools. Guidance only, never a diagnosis.',26)+'''<section class="sec"><div class="wrap grid" style="gap:34px">
<div class="tool"><p class="kicker">02 — Treatment finder</p><h2>What might <em>help?</em></h2><div id="nk-finder"></div></div>
<div class="tool"><p class="kicker">03 — Smile assessment</p><h2>Check your <em>smile.</em></h2><div id="nk-assessment"></div></div>
<div class="tool"><p class="kicker">04 — Symptom guide</p><h2>What is it <em>telling you?</em></h2><div id="nk-symptoms"></div></div>
<div class="tool"><p class="kicker">05 — Appointment planner</p><h2>Plan your <em>call.</em></h2><div id="nk-planner"></div></div>
<div class="tool"><p class="kicker">06 — Cost guidance</p><h2>Honest cost <em>talk.</em></h2><div id="nk-cost"></div></div>
<div class="tool"><p class="kicker">07 — Search</p><h2>Find anything <em>fast.</em></h2><label for="nk-search">Search treatments and pages</label><input id="nk-search" type="search" placeholder="Try: root canal, braces, timings"><div id="nk-search-results"></div></div>
</div></section>'''+cta()
pages['smile-tools.html']=shell('Smile Tools | NK Smile Dental Clinic Chennai','Free smile tools from NK Smile, Chennai: treatment finder, symptom guide, smile assessment and appointment planner. Guidance only — call 098408 62273.','smile-tools.html',tools_body,
extra_js='<script src="assets/tools.js" defer></script><script>window.addEventListener("load",()=>window.NKTools&&NKTools.initAll())</script>')
# APPOINTMENT
pages['appointment.html']=shell('Appointment | NK Smile Dental Clinic Chennai',f'Book a dental appointment at NK Smile, Triplicane, Chennai by calling {PHONE}. Mon–Sat 10 AM–1 PM & 5:30–10 PM, Sunday 10 AM–1 PM.','appointment.html',
page_hero('01 — Appointment','Your smile is <em>one call away.</em>','No forms. No fake “booked” messages. Call, describe your concern, confirm your session directly.',27)+f'''<section class="sec"><div class="wrap grid g2"><div class="tool"><p class="kicker">Plan your call</p><h2>Prepare in <em>30 seconds.</em></h2><div id="nk-planner"></div></div>
<div><p class="kicker">Sessions</p><h2>Morning. Evening. <em>Sunday too.</em></h2><table><tr><th>Day</th><th>Sessions</th></tr><tr><td>Monday–Saturday</td><td>10:00 AM–1:00 PM<br>5:30–10:00 PM</td></tr><tr><td>Sunday</td><td>10:00 AM–1:00 PM</td></tr></table>
<p class="lead" style="margin-top:24px">Bring previous X-rays or reports if you have them, and a list of medicines you take. Severe swelling, fever or a knocked-out tooth outside hours: go to hospital emergency — do not wait.</p></div></div></section>'''+cta(),
extra_js='<script src="assets/tools.js" defer></script><script>window.addEventListener("load",()=>window.NKTools&&NKTools.initAll())</script>')
# FAQ 40
FAQ=[('How do I book an appointment?',f'Call {PHONE} during a session. The clinic confirms directly on the call.'),('What are the timings?','Mon–Sat 10 AM–1 PM and 5:30–10 PM. Sunday 10 AM–1 PM only.'),('Where is the clinic?',ADDR+'. Plus code 377F+JJ Chennai.'),('Is treatment really gentle?','Many reviewers describe gentle, pain-conscious care. Comfort options are explained first.'),('What will treatment cost?','It depends on your tooth and plan. Exact estimate after examination — see our Cost Guidance page.'),('Do you do root canal?','Yes — root canal is among the treatments patients mention in reviews, with comfort explained first.'),('How many visits for root canal?','It depends on infection and the tooth. The plan is explained after examination.'),('Do you place implants?','Implants are mentioned in patient reviews. Suitability is assessed in person.'),('Do you do braces?','Yes — this is a Dental Clinic & Orthodontic Center. Assessment first.'),('Are aligners available?','Confirm on call — suitability depends on your bite.'),('Do you make crowns?','Yes, crowns are mentioned in reviews. If fit feels off, come back for adjustment.'),('Do you do fillings?','Yes, fillings are mentioned in patient reviews.'),('How often should I clean my teeth professionally?','Many people benefit every six months; your gums decide the right interval.'),('My gums bleed. Is that serious?','Bleeding is an early warning. Book a check-up and cleaning assessment.'),('I have severe tooth pain at night. What do I do?','Call in the next session. With swelling, fever or trauma, go to hospital emergency immediately.'),('Do you treat children?','Confirm on call for your child’s age and concern.'),('Is whitening safe?','Only after a suitability check. Confirm availability on call.'),('Do you extract wisdom teeth?','Confirm on call — assessment and X-ray discussion decide.'),('What should I bring?','Previous X-rays/reports and your medicine list, if any.'),('Can I walk in?','Calling first is best so your session is confirmed.'),('Is parking available?','Confirm on call for the latest guidance near Triplicane High Road.'),('Do you accept insurance?','Confirm on call — bring your policy details.'),('Can I pay in instalments?','Ask on call; options are confirmed by the clinic directly.'),('How long does cleaning take?','Usually one session; tartar level decides.'),('Will scaling loosen my teeth?','Scaling removes tartar that was hiding gum problems; teeth may feel different as gums heal. Ask at your visit.'),('How long do braces take?','Months to a couple of years depending on crowding and bite.'),('Do braces hurt?','Mild soreness after adjustments is common and temporary.'),('Implant or bridge — which is better?','Depends on bone, neighbouring teeth and budget. Both are explained.'),('How long does an implant last?','With care and reviews, implants can last many years.'),('What if my crown feels high?','Come back — bite and fit can be checked and adjusted.'),('Sensitivity to cold — normal?','Brief sensitivity can be normal; lingering pain needs examination.'),('Bad breath despite brushing?','Tartar, gum disease or decay may be the cause. A check-up finds it.'),('When should my child first visit?','Early, friendly visits build trust. Confirm timing on call.'),('Do you do dentures?','Confirm on call for your case and options.'),('Can gaps be closed without braces?','Sometimes with bonding or veneers; assessment decides. Confirm on call.'),('Is Sunday open?','Yes, Sunday 10 AM–1 PM. No Sunday evening session.'),('What languages are spoken?','Call and ask for the language you are comfortable with.'),('How do I reach by bus/metro?','Triplicane High Road, Anna Salai — tap Directions for live routes.'),('What if I need to reschedule?','Call as early as you can in session hours.'),('Why no prices on the website?','Honest pricing needs an examination. No guesswork, no surprises — estimate first.')]
faq_html=''.join(f'<div class="faq-item"><button class="faq-q" aria-expanded="false" aria-controls="faq-a-{i}">{q}<span>+</span></button><div class="faq-a" id="faq-a-{i}" role="region">{a}</div></div>' for i,(q,a) in enumerate(FAQ))
faq_ld='<script type="application/ld+json">'+json.dumps({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in FAQ]})+'</script>'
pages['faq.html']=shell('FAQ — 40 Questions | NK Smile Chennai','40 honest answers on timings, root canal, braces, implants, crowns, cost and visiting NK Smile, Triplicane, Chennai. Still unsure? Call 098408 62273.','faq.html',
page_hero('01 — FAQ','Before you <em>visit.</em>','Forty honest answers. Anything else — one call explains everything.',28)+f'<section class="sec"><div class="wrap">{faq_html}</div></section>'+cta(),hero_im=28,extra_ld=faq_ld)
# CONTACT
pages['contact.html']=shell('Contact & Directions | NK Smile Chennai',f'{ADDR}. Call {PHONE}. {HOURS}.','contact.html',
page_hero('01 — Contact','Easy to reach, <em>open every day.</em>','Triplicane High Road, Anna Salai — morning and evening sessions, Sunday mornings.',29)+f'''<section class="sec"><div class="wrap grid g2"><div>
<div class="card"><h3>Address</h3><p>{ADDR}</p><p>Plus code: 377F+JJ Chennai</p></div>
<div class="card" style="margin-top:20px"><h3>Call</h3><p><a href="{TEL}"><b>{PHONE}</b></a></p><p>{HOURS}</p></div>
<div class="card" style="margin-top:20px"><h3>Emergency guidance</h3><p>Severe swelling, fever, uncontrolled bleeding or a knocked-out tooth outside session hours: go to hospital emergency immediately.</p></div></div>
<div><iframe title="NK Smile location map" src="https://www.google.com/maps?q=13.0640113,80.2741105&output=embed" width="100%" height="520" style="border:0;border-radius:28px" loading="lazy" decoding="async"></iframe>
<p style="margin-top:20px"><a class="btn" href="{MAPS}" target="_blank" rel="noopener">Open in Google Maps</a></p></div></div></section>'''+cta())
# GUIDES
GUIDES=[('root-canal-guide','Root Canal, Without the Fear','What actually happens, why it saves teeth, and how comfort is managed.'),('implant-guide','Dental Implants Explained','From assessment to crown — the honest journey of a fixed tooth.'),('braces-guide','Braces & Orthodontics Guide','Crowding, bite, timelines and living well with braces.'),('crown-guide','Crowns & Bridges Guide','Protecting weak teeth and replacing missing ones, fixed and strong.'),('cleaning-guide','Cleaning & Gum Health','Why bleeding gums matter and what scaling really does.'),('kids-guide','Kids Teeth & Gum Care','First visits, habits and prevention that helps for years.')]
gcards=''.join(f'<article class="card treat-card nk-lift"><img src="{img(i+34,900)}" alt="{t}" width="900" height="675" loading="lazy" decoding="async"><div class="in"><p class="num">GUIDE 0{i+1}</p><h3>{t}</h3><p>{d}</p><a href="guides/{s}.html"><b>Read guide →</b></a></div></article>' for i,(s,t,d) in enumerate(GUIDES))
pages['guides.html']=shell('Dental Guides | NK Smile Chennai','Clear, plain-language dental guides from NK Smile, Triplicane, Chennai: root canal, implants, braces, crowns, cleaning and kids teeth. Call 098408 62273.','guides.html',
page_hero('01 — Guides','Understand first. <em>Decide calmly.</em>','Six clear guides, written the way we explain in the chair — plain language, no fear.',34)+f'<section class="sec"><div class="wrap"><div class="grid g3">{gcards}</div></div></section>'+cta())
for i,(s,t,d) in enumerate(GUIDES):
    body=page_hero(f'Guide 0{i+1}',t,d,i+34)+f'''<section class="sec"><div class="wrap" style="max-width:860px">
<p class="lead">{d} This guide is general education — treatment availability and your own plan are confirmed on call and after examination at NK Smile, Triplicane.</p>
<h2>What to <em>know first</em></h2><p class="lead">Most dental problems are easier, gentler and more affordable when caught early. Pain, bleeding, sensitivity that lingers, or a tooth that feels different are all reasons to be examined rather than wait.</p>
<h2>How treatment <em>usually goes</em></h2><div class="steps"><div class="step"><b>1</b><div><h3>Examination</h3><p>History, teeth and gums checked; X-ray discussed if needed.</p></div></div><div class="step"><b>2</b><div><h3>Clear plan</h3><p>Options, visits and estimate guidance explained before anything begins.</p></div></div><div class="step"><b>3</b><div><h3>Gentle treatment</h3><p>Comfort first, at a pace you can relax into.</p></div></div><div class="step"><b>4</b><div><h3>Aftercare & review</h3><p>Home care explained, review timing confirmed.</p></div></div></div>
<h2>Myths, <em>gently retired</em></h2><p class="lead">“It will hurt” — modern anaesthesia and a calm pace change that. “It can wait” — decay and gum disease rarely wait with you. “It will be unaffordable” — patients here describe honest, reasonable guidance; ask for your estimate first.</p>
<h2>Red flags — <em>do not wait</em></h2><p class="lead">Facial swelling, fever with tooth pain, uncontrolled bleeding, or a knocked-out permanent tooth need urgent care. Outside session hours, go to hospital emergency.</p>
<p><a class="btn" href="{TEL}">Call {PHONE}</a></p></div></section>'''+cta()
    pages[f'guides/{s}.html']=shell(f'{t} | NK Smile Chennai',d+f' Explained simply by NK Smile, Triplicane, Chennai. Call {PHONE}.',f'guides/{s}.html',body,depth=1,hero_im=i+34,og_type='article',extra_ld=crumb_ld([('Home',''),('Guides','guides.html'),(t,None)]))
# PRIVACY / TERMS / 404
for slug,title in [('privacy','Privacy Policy'),('terms','Terms of Use')]:
    pages[f'{slug}.html']=shell(f'{title} | NK Smile Chennai',f'{title} for the NK Smile Dental Clinic website, Chennai.',f'{slug}.html',
    page_hero('Legal',title,'Plain-language terms for using this website.',35)+f'''<section class="sec"><div class="wrap" style="max-width:860px"><p class="lead">This website shares information about NK Smile and Profile Dental Clinic & Orthodontic Center, {ADDR}. Call {PHONE} for appointments.</p>
<h2>Information</h2><p class="lead">Content is general dental education, not a diagnosis. Treatment availability, suitability and cost are confirmed after examination. Ratings shown (5.0, 308 reviews) are from the clinic’s Google listing at build time and may change.</p>
<h2>Your data</h2><p class="lead">Tools on this site run in your browser; nothing you type into planners or assessments is submitted or stored by this website. External links (Google Maps, fonts, images) are governed by those providers’ policies.</p>
<h2>Contact</h2><p class="lead">Questions: call {PHONE} during session hours — {HOURS}.</p></div></section>'''+cta())

# Cost guidance page (lane32) — no invented prices
_cost_rows=''.join(f'<tr><td><b>{t}</b></td><td>{d}</td><td>{q}</td></tr>' for t,d,q in [
('Check-up','Confirm availability first; examination depth, X-ray discussion','What did the examination find?'),
('Cleaning & scaling','Tartar amount, gum condition, sessions','How many sessions for my gums?'),
('Fillings','Size, depth, number of surfaces','Tooth-coloured option and shade?'),
('Root canal','Tooth, canals, infection, final crown','Is the crown included in the estimate?'),
('Crowns & bridges','Confirm availability first; material choice, units, lab work','Which material suits my tooth and budget?'),
('Implants','Bone, grafting discussion, crown type','What is included stage by stage?'),
('Braces','Crowding, bite, bracket type, retainers','Are retainers and reviews included?'),
('Aligners','Confirm availability first; case complexity','Is my case suitable at all?'),
('Whitening','Confirm availability; suitability, sessions','Am I a suitable candidate?'),
('Extraction','Confirm availability first; tooth position, surgical complexity','What replacement options follow?'),
('Kids dentistry','Confirm availability first; age, cooperation, treatment type','What does my child need first?'),
('Dentures','Confirm availability first; full/partial, material, fittings','How many fitting visits?')])
pages['cost-guidance.html']=shell('Dental Cost Guidance in Triplicane, Chennai | NK Smile','Honest dental cost guidance from NK Smile Chennai: what affects treatment cost, questions to ask, and why your exact estimate comes after examination. Call '+PHONE+'.','cost-guidance.html',
page_hero('Cost guidance','Honest answers. <em>No guesswork pricing.</em>','No single price fits every mouth. Here is what actually decides your estimate, so you can compare fairly and decide calmly.',37)+f"""<section class="sec"><div class="wrap"><p class="kicker">Why no price list?</p><h2>Examination first. <em>Estimate second.</em></h2><p class="lead">A small filling and a deep one are different treatments. A crown material, an implant stage, braces complexity: each changes the honest number. Quoting before seeing your tooth would be guessing with your money.</p><div class="grid3"><article class="card"><h3>1. Call</h3><p>Tell us the problem on {PHONE}. Sessions {HOURS}.</p></article><article class="card"><h3>2. Examination</h3><p>Your tooth, gums and bite are assessed; options explained in plain words.</p></article><article class="card"><h3>3. Estimate</h3><p>You hear the plan and estimate before treatment begins. Ask every question below.</p></article></div></div></section>
<section class="sec sec-dark"><div class="wrap"><p class="kicker">What decides cost</p><h2>Treatment by treatment, <em>plainly.</em></h2><div style="overflow-x:auto"><table><tr><th>Treatment</th><th>Cost drivers</th><th>Ask specifically</th></tr>{_cost_rows}</table></div><p class="lead">Unverified treatments: please confirm availability on call before visiting. Payment options and insurance: confirm on call, bring your policy details.</p></div></section>
<section class="sec"><div class="wrap"><p class="kicker">Compare fairly</p><h2>Questions that <em>protect you.</em></h2><ul class="lead"><li>Is the final crown included after root canal?</li><li>Are retainers and review visits included with braces?</li><li>Which material is quoted, and what are the alternatives?</li><li>What follow-up visits are included?</li><li>What happens if the plan changes mid-treatment?</li><li>Can I take time to decide after the estimate?</li></ul><p><a class="btn" data-magnetic href="{TEL}">Call {PHONE}</a> <a class="btn btn-ghost" href="appointment.html">Plan your visit</a></p></div></section>"""+cta())

pages['404.html']=shell('Page Not Found | NK Smile Chennai','This page could not be found. Call NK Smile Chennai on '+PHONE+'.','404.html',
page_hero('404','This smile <em>wandered off.</em>','The page you wanted is not here — but care is one call away.',36)+cta(),noindex=True)
# write pages
for path,content in pages.items():
    full=os.path.join(ROOT,path); os.makedirs(os.path.dirname(full),exist_ok=True)
    with open(full,'w',encoding='utf-8') as f:f.write(content)
# sitemap robots manifest vercel ignore
urls=[p for p in pages if p!='404.html']
def _prio(p):
    if p=='index.html': return '1.0'
    if p in ('treatments.html','appointment.html'): return '0.9'
    if p in ('privacy.html','terms.html'): return '0.3'
    if p.startswith('guides/') or p=='gallery.html': return '0.6'
    return '0.8' if '/' not in p else '0.7'
with open(os.path.join(ROOT,'sitemap.xml'),'w') as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+'\n'.join(f'<url><loc>{BASE}/{" " if False else ""}{"" if p=="index.html" else p}</loc><lastmod>2026-12-24</lastmod><priority>{_prio(p)}</priority></url>' for p in urls)+'\n</urlset>\n')
open(os.path.join(ROOT,'robots.txt'),'w').write(f'User-agent: *\nAllow: /\nDisallow: /lanes/\nDisallow: /lanes50/\n\nSitemap: {BASE}/sitemap.xml\n')
json.dump({"name":"NK Smile and Profile Dental Clinic & Orthodontic Center","short_name":"NK Smile","description":"NK Smile and Profile Dental Clinic & Orthodontic Center, Triplicane, Chennai. Rated 5.0 from 308 Google reviews. Call 098408 62273.","lang":"en-IN","id":"/","start_url":"/","scope":"/","display":"standalone","orientation":"portrait","background_color":"#050A18","theme_color":"#050A18","categories":["health","medical"],"icons":[{"src":"/favicon.svg","sizes":"any","type":"image/svg+xml","purpose":"any"},{"src":"/assets/icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"/assets/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"/assets/icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}],"shortcuts":[{"name":"Book appointment","url":"/appointment.html"},{"name":"Call the clinic","url":"/contact.html"},{"name":"Treatments","url":"/treatments.html"}]},open(os.path.join(ROOT,'manifest.webmanifest'),'w'),indent=2)
open(os.path.join(ROOT,'vercel.json'),'w').write(json.dumps({"cleanUrls":False,"trailingSlash":False,"headers":[
 {"source":"/(.*)","headers":[{"key":"X-Content-Type-Options","value":"nosniff"},{"key":"Referrer-Policy","value":"strict-origin-when-cross-origin"},{"key":"X-Frame-Options","value":"SAMEORIGIN"}]},
 {"source":"/assets/(.*)","headers":[{"key":"Cache-Control","value":"public, max-age=86400, stale-while-revalidate=604800"}]},
 {"source":"/(favicon.svg|manifest.webmanifest|sitemap.xml|robots.txt)","headers":[{"key":"Cache-Control","value":"public, max-age=3600"}]},
 {"source":"/(.*).html","headers":[{"key":"Cache-Control","value":"public, max-age=0, must-revalidate"}]}]},indent=2))
open(os.path.join(ROOT,'.gitignore'),'w').write('lanes50/\n.vercel/\n.env*\n')
open(os.path.join(ROOT,'.vercelignore'),'w').write('.vercel\n.env*\nlanes\nlanes50\nbuild.py\n')
open(os.path.join(ROOT,'README.md'),'w').write('# NK Smile and Profile Dental Clinic & Orthodontic Center\n\nTriplicane, Chennai. Rated 5.0 from 308 Google reviews. Call 098408 62273.\n')
print(f'PAGES {len(pages)} IMAGES {len(imgs)}')
for p in sorted(pages): print(p)
