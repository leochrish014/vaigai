"""Vaigai Milk page generator: design tokens, content, HTML, JSON-LD and the client bundle.

Executed by build_site.py with REPO and HERE already defined (see build_site.py).
Sections: assets -> content (SITE, PR, FAQ) -> CSS tokens -> HTML sections -> head/SEO -> page().
"""
import base64,json,os,re
ASSETS=REPO/'frontend'/'website'/'assets'
IMAGE_KEYS=['hero','farm','dairy','combo','curd','carton','crate','ghee','badam','family','butter','cows','cut_milk','cut_ghee','cut_butter','cut_curd']
IMGS={k:'data:image/webp;base64,'+base64.b64encode((ASSETS/'images'/f'{k}.webp').read_bytes()).decode() for k in IMAGE_KEYS}
DIM={k:(1408,768) if k in('farm','dairy') else (1376,768) for k in IMGS}
DIM['cows']=(900,786)
FN={'hero':'vaigai-milk-bottle-crown-splash','farm':'madurai-dairy-farm-cattle-aerial-view','dairy':'vaigai-milk-dairy-madurai-sunrise','combo':'vaigai-paneer-ghee-curd-range','curd':'vaigai-set-curd-clay-pot','carton':'vaigai-fresh-milk-carton-500ml','crate':'vaigai-milk-glass-bottles-wooden-crate','ghee':'vaigai-farm-ghee-jar','badam':'vaigai-badam-flavoured-milk-bottle','family':'vaigai-milk-product-range','butter':'vaigai-fresh-butter-block','cows':'vaigai-dairy-cows-morning-light','cut_milk':'vaigai-milk-bottle-splash-cutout','cut_ghee':'vaigai-ghee-jar-splash-cutout','cut_butter':'vaigai-butter-block-cutout','cut_curd':'vaigai-curd-clay-pot-cutout'}
FNC={'combo':'vaigai-paneer-ghee-curd-cutout','badam':'vaigai-badam-milk-cutout','carton':'vaigai-fresh-carton-cutout','family':'vaigai-milk-range-cutout'}
HP='images/'+FN['cut_milk']+'.webp'
OGF='vaigai-milk-madurai-share.jpg';LOGOF='vaigai-milk-logo.png'
FSK=['combo','badam','carton','family'];CUT={}
for _k in FSK:
    CUT[_k]=json.load(open(ASSETS/'cutouts'/f'{_k}.json'))
    for _s in('main','atl'):IMGS[f'fs_{_k}_{_s}']='data:image/webp;base64,'+base64.b64encode((ASSETS/'cutouts'/f'{_k}_{_s}.webp').read_bytes()).decode()
DIM.update({k:tuple(v) for k,v in json.load(open(ASSETS/'cutouts'/'cutdims.json')).items()})
# Production domain placeholder - replace with actual domain before launch
PROD_DOMAIN='https://vaigaimilk.com/'
SITE=dict(url=PROD_DOMAIN,phone='+91 98765 43210',wa='919876543210',email='hello@vaigaimilk.com',
  street='Goripalayam Main Road',city='Madurai',state='Tamil Nadu',pin='625002')
PR=[
 dict(n='Vaigai Fresh milk',ta='பால்',u='500 ml',p=32,k='carton',d='Everyday pasteurised milk in a clean, sealed pack.',alt='Vaigai Fresh 500 ml milk carton'),
 dict(n='Badam milk',ta='பாதாம்',u='250 ml',p=55,k='badam',d='Roasted almonds and saffron in chilled, creamy milk.',alt='Vaigai Badam flavoured milk bottle with almonds'),
 dict(n='Farm ghee',ta='நெய்',u='500 ml',p=320,k='ghee',d='Golden, grainy and fragrant. Slow-made from fresh cream.',alt='Vaigai Farm Ghee jar with a wooden spoon'),
 dict(n='Set curd',ta='தயிர்',u='400 g',p=60,k='curd',d='Set in a clay pot the traditional way. Thick and cool.',alt='Vaigai set curd in a traditional clay pot'),
 dict(n='Fresh butter',ta='வெண்ணெய்',u='200 g',p=110,k='butter',d='Cold, creamy and just salty enough.',alt='Block of Vaigai fresh butter with a knife'),
 dict(n='Glass bottle milk',ta='பால்',u='500 ml',p=36,k='hero',d='Full cream milk in returnable glass. Pure and simple.',alt='Vaigai Milk glass bottle in a crown splash of milk')]
MO=[
 dict(t='Milk for coffee',k='crate',d='Fresh bottles on the doorstep for the first filter coffee.',p=5,alt='Two Vaigai Milk bottles in a wooden crate on a doorstep'),
 dict(t='Badam milk smoothies',k='badam',d='Cold, creamy badam milk blends smooth with banana and dates.',p=1,alt='Vaigai Badam milk with almonds'),
 dict(t='Curd with breakfast',k='curd',d='Set curd with idli, dosa or a bowl of millet porridge.',p=3,alt='Set curd in a clay pot with berries and almonds'),
 dict(t='Milk for lunchboxes',k='carton',d='Easy, sealed packs for school lunchboxes and bedtime glasses.',p=0,alt='Vaigai Milk 500 ml carton'),
 dict(t='Ghee for desserts',k='butter',d='Butter and ghee for payasam, halwa and festival sweets.',p=4,alt='Vaigai butter on a slate board'),
 dict(t='Milk, curd and ghee',k='combo',d='Milk, paneer, ghee and curd. The whole family in one order.',p=2,alt='Vaigai paneer, ghee and curd')]
FAQ=[
 ('Which areas of Madurai do you deliver to?','We deliver across Anna Nagar, KK Nagar, Teppakulam, Goripalayam, Thirunagar, Tallakulam and nearby areas. Message us on WhatsApp with your pincode to confirm your street.'),
 ('What time does delivery happen?','Morning delivery reaches your doorstep by 5:30 AM so your milk is ready for the first coffee of the day.'),
 ('Is Vaigai Milk pasteurised and tested?','Yes. Every batch is checked at the farm, at the chilling centre and again at our dairy before it is sealed and delivered.'),
 ('Do you offer milk in glass bottles?','Yes. Our full cream milk is available in returnable glass bottles as well as sealed cartons and pouches.'),
 ('How do I place an order or start a daily plan?','Add products to your basket on this page and send the order on WhatsApp, or message us directly to start a daily or weekly delivery plan.'),
 ('Do you supply cafes, restaurants and bulk buyers?','Yes. We supply milk, curd, paneer, butter and ghee in bulk to cafes, hotels and caterers in Madurai. Contact us for pricing.')]
SLIDES=[
 dict(k='cut_milk',tab='Milk',eb='Fresh milk',h='Pure milk, <i>every dawn.</i>',p='Chilled the same morning and delivered to your door in glass by 5:30 AM.',cta='Shop milk',pi=5,c=('#1e7c4c','#0d4328','#061c11'),ac='#9be8b8',parts='milk',alt='Vaigai Milk glass bottle inside a crown splash of fresh milk'),
 dict(k='cut_ghee',tab='Ghee',eb='Farm ghee',h='Golden ghee, <i>slow-made.</i>',p='Fragrant, grainy and rich. Made from fresh cream for pongal, sweets and Sunday meals.',cta='Shop ghee',pi=2,c=('#f2a81d','#a65a00','#2a1300'),ac='#ffd36b',parts='gold',alt='Vaigai Farm Ghee jar with a wooden spoon and a golden splash'),
 dict(k='cut_butter',tab='Butter',eb='Fresh butter',h='Creamy butter, <i>cold and fresh.</i>',p='Cold, soft and just salty enough for hot idlis and crisp dosas.',cta='Shop butter',pi=4,c=('#ecc861','#8f6a18','#2b1f06'),ac='#ffe38a',parts='butter',alt='Block of Vaigai butter with a knife on a slate board in a milk splash'),
 dict(k='cut_curd',tab='Curd',eb='Set curd',h='Thick curd, <i>clay-pot set.</i>',p='Set the traditional way in a clay pot. Thick, cool and gently tangy.',cta='Shop curd',pi=3,c=('#dd7a54','#7d303c','#2a0f1f'),ac='#ffc2a3',parts='curd',alt='Vaigai set curd in a clay pot with blueberries and almonds')]
exec(open(HERE/'ta.py',encoding='utf-8').read())
for p,(nt,dt) in zip(PR,PR_TA):p['nt']=nt;p['dt']=dt
TA=dict(TA_STATIC)
TA['From Farmers to Families.']='பண்ணையிலிருந்து குடும்பங்களுக்கே.'
TA['Fresh from Madurai farms to your doorstep by 5:30 AM.']='மதுரை பண்ணைகளிலிருந்து உங்கள் வாசலுக்கு காலை 5:30க்குள் புதிதாக.'
TA['Start a daily delivery']='தினசரி விநியோகத்தைத் தொடங்குங்கள்'
for sl in SLIDES:
    pass
for m,d in zip(MO,MO_TA):
    TA[m['d']]=d
for p in PR:TA['See '+p['n']]='பார்க்க: '+p['nt']
for (q,a),(tq,tn) in zip(FAQ,FAQ_TA):TA[q]=tq;TA[a]=tn
AREA_LINKS=[('Anna Nagar','milk-delivery-anna-nagar-madurai'),('KK Nagar','milk-delivery-kk-nagar-madurai'),('Teppakulam','milk-delivery-teppakulam-madurai'),('Goripalayam','milk-delivery-goripalayam-madurai'),('Thirunagar','milk-delivery-thirunagar-madurai'),('Tallakulam','milk-delivery-tallakulam-madurai')]
def esc(s):return s.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;').replace('"','&quot;')

MARK=r'''<defs><linearGradient id="gL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c3f58a"/><stop offset=".5" stop-color="#3cb54a"/><stop offset="1" stop-color="#1b8a3c"/></linearGradient><linearGradient id="gR" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34b85a"/><stop offset=".55" stop-color="#0e6b3a"/><stop offset="1" stop-color="#073a22"/></linearGradient>
<linearGradient id="gB" x1="0" x2="1"><stop offset="0" stop-color="#cfe3da"/><stop offset=".3" stop-color="#fff"/><stop offset=".75" stop-color="#f1f8f4"/><stop offset="1" stop-color="#a9c8ba"/></linearGradient><linearGradient id="gH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7bdc6e"/><stop offset="1" stop-color="#1b8a3c"/></linearGradient></defs>
<path d="M3 10C19 6 33 18 33 52C12 49 1 30 3 10Z" fill="url(#gL)"/><path d="M61 10C45 6 31 18 31 52C52 49 63 30 61 10Z" fill="url(#gR)"/>
<path d="M6 13C19 14 28 24 30 44" stroke="#fff" stroke-opacity=".5" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<rect x="28" y="8" width="8" height="5.5" rx="1.6" fill="#0e6b3a"/><rect x="28" y="8" width="8" height="1.6" rx=".8" fill="#fff" opacity=".35"/>
<path d="M28.6 13.5H35.4V19C35.4 21.2 41.5 22.2 41.5 29V50C41.5 52.5 39.8 54 37.5 54H26.5C24.2 54 22.5 52.5 22.5 50V29C22.5 22.2 28.6 21.2 28.6 19Z" fill="url(#gB)" stroke="#0a4d2b" stroke-opacity=".3" stroke-width=".6"/>
<rect x="22.5" y="33" width="19" height="11" fill="#1d8a45"/><path d="M32 35.2C32 35.2 29.5 38.2 29.5 39.8a2.5 2.5 0 0 0 5 0C34.5 38.2 32 35.2 32 35.2Z" fill="#fff"/>
<path d="M25.4 26V49" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>
<path d="M0 52C12 46 22 50 32 52C44 54 54 48 64 51V62H0Z" fill="url(#gH)"/><path d="M0 57C14 53 26 57 38 56C48 55 56 53 64 55V62H0Z" fill="#0e6b3a" opacity=".9"/>'''

# Forest green / warm off-white design tokens (cinematic editorial palette)
LIGHT=dict(
    bg='#faf9f5',           # warm off-white
    bg2='#f1efe8',          # warm off-white elevated
    bg3='#e6e3da',          # warm off-white pressed
    ink='#0d2a1c',          # forest green (near-black)
    muted='#39463f',        # muted forest
    line='rgba(13,42,28,.12)',
    accent='#f6e016',       # gold
    accent2='#0d2a1c',      # forest
    card='#ffffff',         # pure white cards
    foot='#0d2a1c',         # forest footer
    footink='#faf9f5',      # warm off-white on footer
    price='#0d2a1c',        # forest prices
    shadow='rgba(13,42,28,.14)',
    gold='#f6e016',
    glass='rgba(255,255,255,.72)',     # glassmorphic surface
    glassBorder='rgba(13,42,28,.08)',   # glassmorphic border
    glassShadow='rgba(13,42,28,.12)',   # glassmorphic shadow
    p1='#efe7d3',p2='#f4e6d8',p3='#f0e2dc',p4='#eae4d2',p5='#f5efdf',p6='#e9e1cd'
)
DARK=dict(
    bg='#0a1f15',           # deep forest
    bg2='#102a1d',          # deep forest elevated
    bg3='#153422',          # deep forest pressed
    ink='#faf9f5',          # warm off-white text
    muted='#9bb8a8',        # muted sage
    line='rgba(255,255,255,.10)',
    accent='#f6e016',       # gold
    accent2='#0a1f15',      # deep forest
    card='#102a1d',         # elevated surface
    foot='#06160f',         # deepest forest
    footink='#faf9f5',      # warm off-white on footer
    price='#f6e016',        # gold prices
    shadow='rgba(0,0,0,.55)',
    gold='#f6e016',
    glass='rgba(16,42,29,.78)',        # glassmorphic surface dark
    glassBorder='rgba(255,255,255,.06)',# glassmorphic border dark
    glassShadow='rgba(0,0,0,.45)',      # glassmorphic shadow dark
    p1='#1a2d21',p2='#1d2c22',p3='#202a26',p4='#1c2d1f',p5='#1e2f26',p6='#192b20'
)
def tok(d):return ''.join(f'--{k}:{v};' for k,v in d.items())
TOKENS=f":root{{{tok(LIGHT)}color-scheme:light}}\n@media(prefers-color-scheme:dark){{:root:not([data-theme=\"light\"]){{{tok(DARK)}color-scheme:dark}}}}\n:root[data-theme=\"dark\"]{{{tok(DARK)}color-scheme:dark}}\n:root[data-theme=\"light\"]{{{tok(LIGHT)}color-scheme:light}}"

NOGS=lambda p:f'''{p} #pre{{display:none!important}}{p} .hs:not(.on){{display:none!important}}'''

CSS=TOKENS+r'''/* ---------- tokens ---------- */
:root{
--gut:clamp(16px,5vw,80px);--nav:72px;
--padt:36px;--padb:36px;
--r-sm:8px;--r-md:12px;--r-lg:20px;--r-btn:999px;
--t-h1:clamp(32px,4.6vw,58px);--t-h2:clamp(26px,3vw,44px);--t-h3:clamp(17px,1.45vw,21px);
--t-lead:clamp(16px,1.15vw,19px);--t-body:16px;--t-small:14px;--t-label:13px;--t-stat:clamp(26px,2.5vw,40px);
--mx:0;--my:0;box-sizing:border-box;
padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)
}
@media(min-width:600px){:root{--gut:clamp(64px,6vw,80px)}}
@media(max-width:600px){:root{--padt:28px;--padb:28px}}
/* The hero ends on the fold; the dairy band needs the same air before it as the sections below. */
@media(max-width:600px){#intro{padding-top:calc(var(--padt) + 96px)}}
html{background:var(--bg);scroll-padding-top:calc(var(--nav) + 20px);scroll-behavior:auto}
*{box-sizing:border-box;margin:0}
body{font:400 var(--t-body)/1.6 'Archivo',system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--ink);background:var(--bg);overflow-x:clip;-webkit-font-smoothing:antialiased}
h1,h2,h3,h4{font-family:'Archivo',system-ui,sans-serif;font-weight:400;letter-spacing:-.025em;line-height:1.06;text-wrap:balance}
h1{font-size:var(--t-h1);letter-spacing:-.035em;line-height:1.0}
h2{font-size:var(--t-h2);line-height:1.04}
h3{font-size:var(--t-h3);font-weight:500;line-height:1.25}
p{text-wrap:pretty}
a{color:inherit;text-decoration:none}
button{font:inherit;color:inherit;cursor:pointer}
img{display:block;max-width:100%}
ul,ol{list-style:none;padding:0}
:focus-visible{outline:2px solid var(--accent2);outline-offset:3px;border-radius:4px}
::selection{background:var(--accent);color:var(--accent2)}
.sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

/* ---------- layout ---------- */
.wrap{width:min(100% - 2*var(--gut),1280px);margin-inline:auto}
main{display:block}
.section{position:relative;height:calc(var(--h,1)*100vh);display:flex;flex-direction:column;padding:var(--padt) 0 var(--padb);overflow:clip}
.section>.wrap{flex:1;min-height:0;display:flex;flex-direction:column}
.grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px}
.label{display:block;font-size:var(--t-label);font-weight:500;letter-spacing:.02em;text-transform:uppercase;color:var(--muted);margin-bottom:16px}
.lead{font-size:var(--t-lead);line-height:1.5;color:var(--muted);max-width:46ch}
.note{font-size:var(--t-small);color:var(--muted);line-height:1.55;max-width:46ch}
.muted{color:var(--muted)}
.frame{position:relative;overflow:hidden;border-radius:var(--r-lg);background:var(--bg3)}
.frame img{width:100%;height:100%;object-fit:cover;transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.frame:hover img{transform:scale(1.03)}

/* ---------- buttons ---------- */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:0 24px;border-radius:var(--r-btn);border:1px solid transparent;font-size:15px;font-weight:500;letter-spacing:-.01em;text-decoration:none;white-space:nowrap;background:transparent;color:var(--ink);transition:transform .18s cubic-bezier(.2,.8,.2,1),background .18s,border-color .18s,color .18s}
.btn svg{width:18px;height:18px;flex:none;transition:transform .25s cubic-bezier(.2,.8,.2,1)}
.btn--primary{background:var(--ink);color:var(--bg)}
.btn--primary:hover{transform:translateY(-2px)}
.btn--primary:hover svg{transform:translateX(4px)}
.btn--primary:active{transform:translateY(1px)}
.btn:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.btn--secondary{border-color:var(--line);color:var(--ink);background:transparent}
.btn--secondary:hover{border-color:var(--ink);transform:translateY(-2px)}
.btn.wa{background:#0b7a3e;color:#fff}
.btn.wa:hover{transform:translateY(-2px)}
.btn-row{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
.btn-row>.btn{flex:0 1 auto}
.link{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;transition:opacity .18s}
.link:hover{opacity:.65}
.skip{position:absolute;left:0;top:-80px;z-index:5;background:var(--ink);color:var(--bg);padding:10px 18px;border-radius:var(--r-btn);font-weight:500;font-size:14px}
.skip:focus{top:0}

/* ---------- nav ---------- */
header.nav{position:fixed;top:0;left:0;right:0;z-index:60;height:calc(var(--nav) + env(safe-area-inset-top,0px));padding-top:env(safe-area-inset-top,0px);background:var(--bg);border-bottom:1px solid var(--line)}
.nav-in{position:relative;height:var(--nav);display:flex;align-items:center;gap:clamp(10px,2.2vw,28px)}
.logo{display:flex;align-items:center;gap:9px;min-height:44px;color:var(--ink);flex:none;white-space:nowrap}
.logo svg{width:32px;height:31px;flex:none}
.logo span{display:flex;align-items:baseline;gap:7px;line-height:1;white-space:nowrap}
.logo b{font-size:20px;font-weight:500;letter-spacing:-.03em;white-space:nowrap}
.logo span b{letter-spacing:-.02em}
.nav-links{display:flex;align-items:center;gap:clamp(6px,1.4vw,18px);flex:1;min-width:0}
.nav-links>a{font-size:15px;font-weight:500;min-height:44px;display:inline-flex;align-items:center;white-space:nowrap;position:relative;transition:opacity .2s;padding:0 4px}
.nav-links>a::after{content:"";position:absolute;left:4px;right:4px;bottom:9px;height:2px;background:var(--ink);transform:scaleX(0);transform-origin:0 50%;transition:transform .3s cubic-bezier(.2,.8,.2,1)}
.nav-links>a:hover::after{transform:scaleX(1)}
.nav-tools{display:flex;align-items:center;gap:8px;margin-left:auto;flex:none}
.icon-btn{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:transparent;display:grid;place-items:center;color:var(--ink);font-size:15px;font-weight:500;transition:border-color .2s,transform .18s}
.icon-btn:hover{border-color:var(--ink);transform:translateY(-1px)}
.icon-btn svg{width:18px;height:18px}
#langbtn{width:auto;padding:0 12px;border-radius:var(--r-btn)}
#cartbtn{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px;border:0;border-radius:var(--r-btn);background:var(--ink);color:var(--bg);font-size:15px;font-weight:500;white-space:nowrap;transition:transform .18s}
#cartbtn:hover{transform:translateY(-2px)}
#cartbtn:active{transform:translateY(1px)}
#cartbtn svg{width:17px;height:17px}
:root[data-theme="dark"] .ic-moon{display:none}:root:not([data-theme="dark"]) .ic-sun{display:none}
.asst-launch{display:inline-flex;align-items:center;gap:6px;height:44px;padding:0 12px 0 8px;border-radius:var(--r-btn);border:1px solid var(--line);background:transparent;color:var(--ink);font-size:15px;font-weight:500;cursor:pointer;white-space:nowrap;transition:transform .2s,border-color .2s}
.asst-launch:hover{transform:translateY(-1px);border-color:var(--ink)}
.asst-launch svg{width:22px;height:22px}
.asst-launch.nudge{animation:nudge 1.2s ease-in-out 3}@keyframes nudge{50%{transform:translateY(-6px)}}
@media(max-width:1180px){.cw{display:none}}
@media(max-width:900px){.nav-links>a{font-size:14px}.asst-launch span{display:none}.asst-launch{padding:0 10px}}
@media(max-width:1120px){.nav-links{display:none}}
@media(max-width:600px){#langbtn{display:none}#cartbtn{padding:0 14px;font-size:14px}.nav-in{gap:10px}.nav-tools{gap:6px}}
@media(max-width:360px){#cartbtn span{display:none}.logo b{font-size:18px}}

/* ---------- hero ---------- */
#hero{position:relative;height:100vh;min-height:600px;display:flex;overflow:clip;background:var(--bg)}
#hero>.wrap{position:relative;z-index:2;display:flex;align-self:stretch;min-height:0;padding-top:calc(var(--nav) + clamp(8px,1.4vh,18px));padding-bottom:24px}
.hero-text{display:flex;flex-direction:column;flex:1;min-height:0;gap:clamp(6px,1.1vh,12px);width:100%}
.hero-head{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px;align-items:start}
.hero-head h1{grid-column:1/span 6}
.hero-side{grid-column:7/span 6;display:flex;flex-direction:column;align-items:flex-start;gap:16px}
.hero-side .lead{max-width:44ch;font-size:15px;line-height:1.45}
.hslides{position:relative;flex:1;min-height:0}
.hs{position:absolute;inset:0;display:none;flex-direction:column;gap:6px;min-height:0}
.hs.on{display:flex}
.hs-prod{position:relative;flex:1;min-height:0}
.hs-prod img{width:100%;height:100%;object-fit:contain;object-position:50% 50%;transition:transform .7s cubic-bezier(.2,.8,.2,1)}
.hs:hover .hs-prod img{transform:scale(1.015)}
.hs-copy{display:flex;align-items:baseline;gap:2px 16px;flex-wrap:wrap;min-height:22px}
.hs-copy .hn{font-size:16px;font-weight:500;letter-spacing:-.01em;line-height:1.2}
.hs-copy .hp{font-size:var(--t-small);color:var(--muted)}
.hs-copy a{font-size:var(--t-small);font-weight:500;margin-left:auto;display:inline-flex;align-items:center;gap:6px}
.hs-copy a svg{width:15px;height:15px;transition:transform .2s}
.hs-copy a:hover svg{transform:translateX(3px)}
.hero-ctl{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.htabs{display:flex;gap:4px;flex-wrap:wrap}
.htabs button{min-height:44px;padding:0 18px;border-radius:var(--r-btn);border:1px solid var(--line);background:transparent;color:var(--muted);font-size:15px;font-weight:500;white-space:nowrap;transition:background .2s,color .2s,border-color .2s}
.htabs button:hover{color:var(--ink);border-color:var(--ink)}
.htabs button[aria-selected="true"]{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.har{display:flex;gap:6px}
.ar{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:transparent;color:var(--ink);font-size:15px;transition:border-color .2s,transform .18s}
.ar:hover{border-color:var(--ink);transform:translateY(-1px)}
@media(max-width:900px){
 .hero-head{grid-template-columns:1fr;gap:12px}
 .hero-head h1,.hero-side{grid-column:auto}
 .hero-side{gap:14px}
 .hero-side .lead{max-width:44ch}
 .hs-copy a{margin-left:0;min-height:44px}
 #hero{min-height:560px}
}
@media(max-width:600px){
 .btn-row>.btn{flex:1 1 100%}
 .hs-copy .hn{font-size:16px}
 .htabs button{padding:0 14px;font-size:14px}
 .hero-ctl{gap:8px}
}

/* ---------- intro ---------- */
#intro{background:var(--bg)}
.ig{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px;flex:1;min-height:0}
.ig .icopy{grid-column:span 6;display:flex;flex-direction:column;justify-content:space-between;gap:28px;min-width:0}
.ig .iph{grid-column:span 6;min-height:0}
.ig h2{max-width:18ch}
.facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.facts li{display:flex;flex-direction:column;gap:6px}
.facts b{font-size:var(--t-stat);font-weight:400;letter-spacing:-.035em;line-height:1}
.facts span{font-size:var(--t-label);color:var(--muted);max-width:18ch}
@media(max-width:900px){.ig{grid-template-columns:1fr}.ig .icopy,.ig .iph{grid-column:auto}.ig .iph{height:min(42vh,56vw);min-height:0}}

/* ---------- story ---------- */
#story{background:var(--bg2)}
.sg{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px;flex:1;min-height:0}
.sg .scopy{grid-column:span 6;display:flex;flex-direction:column;gap:24px;min-width:0}
.sg .sph{grid-column:span 6;min-height:0}
.sg h2{max-width:16ch}
.steps{display:grid;gap:0;flex:1;align-content:space-between}
.steps li{display:block;padding:10px 0}
.steps em{display:block;font-style:normal;font-size:var(--t-label);font-weight:500;color:var(--muted);margin-bottom:5px;font-variant-numeric:tabular-nums}
.steps h3{margin-bottom:4px}
.steps p{font-size:15px;color:var(--muted);line-height:1.55;max-width:38ch}
@media(max-width:900px){.sg{grid-template-columns:1fr}.sg .scopy,.sg .sph{grid-column:auto}.sg .sph{height:min(36vh,46vw)}.steps{flex:none;align-content:start;padding-top:6px}.steps li{padding:8px 0}}

/* ---------- brand band ---------- */
#beyond{background:var(--foot);color:#f7f7f7;--ink:#f7f7f7;--muted:#a8b6ad;--line:rgba(255,255,255,.16);overflow:clip}
#beyond h2{max-width:15ch}
#beyond .lead{color:#cbd6ce}
.bg2col{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px;flex:1;min-height:0}
.bg2col .bcopy{grid-column:span 6;display:flex;flex-direction:column;justify-content:space-between;gap:24px;min-width:0}
.bg2col .bstage{grid-column:span 6;min-height:0;position:relative}
.bg2col .bstage img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 50%}
#beyond .btn--primary{background:var(--accent);color:var(--accent2)}
#beyond .btn--primary:hover{background:#ffe63d}
footer.closing .btn--primary{background:var(--accent);color:#0d2a1c}
footer.closing .btn--primary:hover{background:#ffe63d}
@media(max-width:900px){.bg2col{grid-template-columns:1fr}.bg2col .bcopy,.bg2col .bstage{grid-column:auto}.bg2col .bstage{height:min(40vh,54vw)}}

/* ---------- range ---------- */
#range{background:var(--bg)}
.rhead{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:16px 24px;align-items:end;margin-bottom:clamp(12px,1.6vh,22px)}
.rhead h2{grid-column:span 6}
.rbar{grid-column:span 6;min-width:0}
.rbar .who{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"title price" "desc acts";gap:6px 24px;align-items:start}
.rline{grid-area:title;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.rbar h3{font-size:18px}
.rbar .meta{font-size:var(--t-label);color:var(--muted)}
.rbar .pr{grid-area:price;font-size:17px;font-weight:500;line-height:1.3}
.rbar .acts{grid-area:acts;display:flex;gap:8px;align-items:center}
#pd1{grid-area:desc;font-size:var(--t-label);color:var(--muted);max-width:48ch;line-height:1.45}
#dc{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:1fr 1fr;gap:24px}
.rgrid{display:contents}
.rrow{display:contents}
.pcard{display:flex;flex-direction:column;gap:7px;min-height:0;min-width:0;padding:0;border:0;background:none;text-align:left;transition:transform .22s cubic-bezier(.2,.8,.2,1)}
.pcard.wide{display:grid;grid-template-columns:clamp(84px,38%,132px) minmax(0,1fr);grid-template-rows:auto auto;gap:2px 14px;align-content:center;padding:10px;border-radius:var(--r-lg);background:var(--bg2)}
.pcard.wide .frame{grid-row:1/span 2;aspect-ratio:1.2;min-height:0;border-radius:var(--r-sm)}
.pcard.wide .prow{grid-column:2;align-self:end;flex-direction:column;align-items:flex-start;gap:2px}
.pcard.wide p{grid-column:2;align-self:start}
.pcard .frame{flex:1;min-height:0;border-radius:var(--r-md);background:var(--bg2)}
.pcard .frame[data-g="1"]{background:var(--p1)}.pcard .frame[data-g="2"]{background:var(--p2)}.pcard .frame[data-g="3"]{background:var(--p3)}
.pcard .frame[data-g="4"]{background:var(--p4)}.pcard .frame[data-g="5"]{background:var(--p5)}.pcard .frame[data-g="6"]{background:var(--p6)}
.pcard:hover{transform:translateY(-2px)}
.prow{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.pcard h3{font-size:var(--t-h3);line-height:1.2}
.pcard p{font-size:var(--t-label);color:var(--muted);line-height:1.3}
.pcard .pr{font-size:var(--t-small);font-weight:500;color:var(--ink);white-space:nowrap}
.pcard[aria-pressed="true"] .frame{outline:2px solid var(--ink);outline-offset:2px}
@media(max-width:900px){#dc{grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,minmax(0,1fr));gap:16px 24px;align-content:start}.pcard .frame{flex:none;aspect-ratio:1.7}}
@media(max-width:900px){.rhead{grid-template-columns:1fr}.rhead h2,.rbar{grid-column:auto}.rbar .who{grid-template-columns:1fr;grid-template-areas:"title" "desc" "price" "acts"}.rbar .acts{margin-top:6px}}
@media(max-width:600px){.pcard h3{font-size:16px}}

/* ---------- moments ---------- */
#moments{background:var(--bg2)}
.mm{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px;flex:1;min-height:0}
.mm .mcopy{grid-column:span 6;display:flex;flex-direction:column;gap:18px;min-width:0}
.mm .mpic{grid-column:span 6;display:flex;flex-direction:column;gap:14px;min-height:0}
.mm h2{max-width:15ch}
#ml{display:flex;flex-direction:column;justify-content:space-between;flex:1;min-height:0}
#ml button{display:block;width:100%;text-align:left;background:none;border:0;padding:7px 0;font-size:clamp(17px,1.6vw,21px);line-height:1.25;letter-spacing:-.01em;color:var(--muted);transition:color .22s,padding-left .22s}
#ml button:hover{color:var(--ink);padding-left:8px}
#ml button.on{color:var(--ink);font-weight:500}
#mp{position:relative;flex:1;min-height:0;border-radius:var(--r-lg);overflow:hidden;background:var(--bg3)}
.mm-img{position:absolute;inset:0}
#mp img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none}
#mp img.on{display:block}
#mp:hover img{transform:scale(1.03)}
#mcap{min-height:96px}
.mcx{display:none}
.mcx.on{display:block}
.mcx h3{margin-bottom:4px}
.mcx p{font-size:var(--t-small);color:var(--muted);max-width:42ch;margin-bottom:8px}
@media(max-width:900px){.mm{grid-template-columns:1fr}.mm .mcopy,.mm .mpic{grid-column:auto}.mm .mpic{}#mp{flex:none;aspect-ratio:16/10}#ml{gap:0}#mcap{min-height:0}}

/* ---------- quality ---------- */
#quality{background:var(--bg)}
.qg{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px;flex:1;min-height:0}
.qg .qcopy{grid-column:span 6;display:flex;flex-direction:column;justify-content:space-between;gap:24px;min-width:0}
.qg .qimg{grid-column:span 6;min-height:0}
#quality h2{max-width:15ch}
.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.stats li{padding-top:10px}
.stats b{display:block;font-size:var(--t-stat);font-weight:400;letter-spacing:-.03em;line-height:1}
.stats span{display:block;font-size:var(--t-label);color:var(--muted);line-height:1.4;margin-top:6px}
@media(max-width:900px){.qg{grid-template-columns:1fr}.qg .qcopy,.qg .qimg{grid-column:auto}.qg .qimg{height:min(40vh,54vw)}}

/* ---------- faq ---------- */
#faq{background:var(--bg2)}
.faqs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 48px;flex:1;align-content:space-between;margin:16px 0 0}
.faqs>div{padding:12px 0}
.faqs dt{font-size:var(--t-h3);font-weight:500;letter-spacing:-.01em;line-height:1.25;margin-bottom:5px}
.faqs dd{margin:0;font-size:15px;color:var(--muted);line-height:1.5;max-width:44ch}
.faqnote{margin-top:16px;font-size:15px;color:var(--muted)}
@media(max-width:800px){.faqs{grid-template-columns:1fr;align-content:start;gap:0}.faqs>div{padding:8px 0}.faqs dd{font-size:14px}}
@media(max-width:1023px) and (min-width:640px){.section{padding-bottom:calc(var(--padb) + 6vh)}#hero>.wrap{padding-bottom:calc(24px + 6vh)}}

/* ---------- close ---------- */
#cta{background:var(--bg);overflow:clip}
.cg{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px;flex:1;min-height:0}
.cg .ccopy{grid-column:span 6;display:flex;flex-direction:column;justify-content:space-between;gap:20px;min-width:0}
.cg .cph{grid-column:span 6;min-height:0}
#cta h2{max-width:14ch}
#basket{font-size:var(--t-small);color:var(--muted);max-width:44ch}
#basket p{margin:0}
#basket ul{margin:6px 0 10px}
#basket li{display:flex;justify-content:space-between;gap:12px;padding:7px 0;color:var(--ink);font-size:var(--t-small)}
.bt{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:6px}
.bt b{font-size:17px;font-weight:500;color:var(--ink)}
#basket .btn{margin-top:10px;min-height:44px;font-size:14px;padding:0 18px}
.acct-box{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;padding-top:16px}
.acct-box b{display:block;font-size:15px;font-weight:500;margin-bottom:2px}
.acct-box p{font-size:var(--t-small);color:var(--muted);line-height:1.5;max-width:40ch}
.acct-btn{background:transparent;border:1px solid var(--line);color:var(--ink)}
.acct-btn:hover{border-color:var(--ink);transform:translateY(-2px)}
@media(max-width:900px){.cg{grid-template-columns:1fr}.cg .ccopy,.cg .cph{grid-column:auto}.cg .cph{height:min(40vh,54vw)}}

/* ---------- footer ---------- */
footer.closing{--ink:#f7f7f7;--bg:#0d2a1c;--muted:rgba(247,247,247,.72);--line:rgba(255,255,255,.22);background:var(--foot);color:var(--footink);min-height:100vh;display:flex;flex-direction:column;padding:var(--padt) 0 var(--padb)}
footer.closing>.wrap{display:flex;flex-direction:column;flex:1;min-height:0;margin-inline:auto}
.fmain{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-between;gap:clamp(20px,3vh,36px)}
.fclose{display:flex;flex-direction:column;align-items:flex-start;gap:20px;padding-bottom:8px}
.fclose h2{font-size:clamp(26px,3vw,44px);max-width:20ch}
.fcols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px}
.fmark{font-size:clamp(44px,10vw,132px);font-weight:400;letter-spacing:-.045em;line-height:.86;color:rgba(247,247,247,.16);white-space:nowrap;overflow:hidden}
.fcol{min-width:0}
.fcol p a{display:inline-flex;align-items:center;min-height:44px}
footer .logo{color:var(--footink)}
.fh{font-size:var(--t-label);font-weight:500;letter-spacing:.02em;text-transform:uppercase;color:rgba(247,247,247,.62);margin-bottom:10px}
footer address{font-style:normal;font-size:var(--t-small);line-height:1.8;color:rgba(247,247,247,.88)}
footer p{font-size:var(--t-small);line-height:1.8;color:rgba(247,247,247,.88)}
footer a{color:var(--footink);text-underline-offset:3px}
footer a:hover{text-decoration:underline}
.flegal{flex:none;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px 24px;align-items:start;padding-top:18px;border-top:1px solid rgba(255,255,255,.14)}
.fareas{grid-column:span 6;min-width:0}
.fareas ul{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px 18px}
.fareas a{display:inline-flex;min-height:44px;align-items:center;font-size:var(--t-small);color:rgba(247,247,247,.8)}
.fareas a:hover{color:#fff}
.fmeta{grid-column:span 6;display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.fmeta .flinks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 14px;font-size:var(--t-small)}
.fmeta .flinks a{display:inline-flex;align-items:center;min-height:44px}
.legal{font-size:12px;color:rgba(247,247,247,.5);line-height:1.6}
@media(max-width:900px){.fcols{grid-template-columns:repeat(2,minmax(0,1fr))}.fmark{font-size:clamp(38px,13vw,90px)}.flegal{grid-template-columns:1fr}.fareas,.fmeta{grid-column:auto}}
@media(max-width:600px){.fcols{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}footer.closing{min-height:100vh;padding:var(--padt) 0 var(--padb)}.fmain{gap:16px}.fclose h2{font-size:26px}
 .fclose{gap:12px}.fclose .btn-row{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;width:100%}
 .fclose .btn-row>.btn{width:100%}
 .fmark{display:none}.flegal{padding-top:10px;gap:8px 24px}
 footer address,footer p{line-height:1.55}
 .fareas a,.fmeta .flinks a{min-height:36px}
 .faqs>div{padding:3px 0}.faqs dt{margin-bottom:1px;font-size:16px}.faqs{margin-top:8px;flex:0 1 auto}
 #dc{grid-template-rows:none;align-content:start}
 .faqs dd{font-size:13.5px;line-height:1.42}.faqnote{margin-top:10px;font-size:14px}
 .steps li{padding:7px 0}.steps p{line-height:1.5}
 .pcard .frame{aspect-ratio:1.8}.pcard p{font-size:12px}
 .sg .sph{height:min(38vh,46vw)}.steps{padding-top:0}}

/* ---------- assistant ---------- */
.asst{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:95;width:min(392px,calc(100vw - 24px));height:min(640px,calc(100vh - 110px));display:flex;flex-direction:column;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:var(--r-lg);box-shadow:0 30px 80px -20px rgba(0,0,0,.45);overflow:hidden;font-family:'Archivo',sans-serif}.asst[hidden]{display:none}
.asst-h{display:flex;align-items:center;gap:10px;padding:10px 12px 10px 14px;background:var(--ink);color:var(--bg)}
.asst-av{width:36px;height:36px;border-radius:50%;background:var(--bg);display:grid;place-items:center;flex:none;color:var(--ink)}
.asst-av svg{width:24px;height:23px}
.asst-h b{display:block;font-size:15px;font-weight:500;line-height:1.2}
.asst-h small{opacity:.8;font-size:12px}
.asst-x{margin-left:auto;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:inherit;font-size:22px;line-height:1}
.asst-log{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}
.m{max-width:88%;padding:10px 13px;border-radius:14px;font-size:15px;line-height:1.45;white-space:pre-line;overflow-wrap:anywhere}
.m.b{align-self:flex-start;background:var(--bg2);border:1px solid var(--line);border-bottom-left-radius:4px}
.m.u{align-self:flex-end;background:#0b7a3e;color:#fff;border-bottom-right-radius:4px}
.typing i{display:inline-block;width:6px;height:6px;margin:0 2px;border-radius:50%;background:var(--muted);animation:tp 1s infinite}
.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}@keyframes tp{50%{transform:translateY(-4px);opacity:.5}}
.pc{align-self:stretch;display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px}
.pc>div{flex:0 0 200px;background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);overflow:hidden}
.pc img{width:100%;aspect-ratio:16/9;object-fit:cover;background:var(--bg2);display:block}
.pc .pb{padding:10px}
.pc h4{margin:0;font-size:15px;font-weight:500}
.pc p{margin:2px 0 6px;font-size:13px;color:var(--muted);line-height:1.35}
.pc .pr{font-weight:500;color:var(--price);margin-bottom:8px;font-size:14px}
.pc button{min-height:44px;border-radius:var(--r-btn);border:0;background:var(--ink);color:var(--bg);font-weight:500;padding:0 16px;width:100%;font-size:14px}
.asst-chips{display:flex;gap:8px;flex-wrap:wrap;padding:4px 14px 8px}.asst-chips:empty{display:none}
.asst-chips button,.asst-chips a{min-height:44px;display:inline-flex;align-items:center;border-radius:var(--r-btn);border:1px solid var(--line);background:var(--bg2);color:var(--ink);padding:0 14px;font-size:14px;text-decoration:none}
.asst-chips a{background:#0b7a3e;color:#fff;border-color:#0b7a3e;font-weight:500}
.asst-in{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--line);align-items:center}
.asst-in input{flex:1;min-width:0;min-height:44px;border-radius:var(--r-btn);border:1px solid var(--line);background:var(--bg2);color:var(--ink);padding:0 16px;font-size:16px}
.asst-in button{width:44px;height:44px;border-radius:50%;border:0;background:var(--ink);color:var(--bg);display:grid;place-items:center;flex:none}
.asst-in button svg{width:20px;height:20px}
.asst-in .mic{background:transparent;color:var(--ink);border:1px solid var(--line)}
.asst-in .mic[hidden]{display:none}
.asst-in .mic.on{background:#b3261e;color:#fff;border-color:#b3261e}
.asst-note{margin:0;padding:0 14px 10px;font-size:12px;color:var(--muted)}
@media(max-width:600px){.asst{inset:0;width:100%;height:100dvh;border-radius:0}}

/* ---------- consent ---------- */
.consent{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);width:min(640px,92vw);z-index:90;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:var(--r-md);padding:14px 18px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;box-shadow:0 20px 50px -20px rgba(0,0,0,.35)}
.consent p{flex:1 1 260px;font-size:14px;line-height:1.45}
.consent button{min-height:44px;border-radius:var(--r-btn);border:1px solid var(--line);background:transparent;padding:0 18px;font-weight:500;font-size:14px}
.consent .y{background:var(--ink);border-color:var(--ink);color:var(--bg)}

/* ---------- motion (entrance only, visible at rest) ---------- */
.enter-up{opacity:1;transform:none}
@media(prefers-reduced-motion:no-preference){
 #hero .enter-up{animation:heroIn .7s cubic-bezier(.2,.8,.2,1) both}
 #hero .enter-up:nth-child(2){animation-delay:.06s}
 #hero .enter-up:nth-child(3){animation-delay:.12s}
 @keyframes heroIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
}
@media(prefers-reduced-motion:reduce){
 *{animation:none!important;transition:none!important}
}
'''+NOGS('.nogs')


def img(k,alt,eager=False,prod=True,extra=''):
    w,h=DIM[k]
    n=FN.get(k,k)
    ss=(f'srcset="images/{n}-480.webp 480w, images/{n}.webp {w}w" sizes="(max-width:480px) 480px, 100vw" ' if prod else '')
    s=f'<img data-img="{k}" '+(f'src="images/{n}.webp" ' if prod else '')+ss+f'width="{w}" height="{h}" alt="{esc(alt)}" decoding="async" '+('fetchpriority="high" ' if eager else ('loading="lazy" ' if prod else ''))+extra+'>'
    return s

def body(prod):
    I=lambda k,alt,**kw:img(k,alt,prod=prod,**kw)
    def CT(k,alt,extra=''):
        x,y,w,h=CUT[k]['main']
        src=(f'src="images/cut/{FNC[k]}.webp" loading="lazy" ' if prod else '')
        return f'<img {src}width="{w}" height="{h}" alt="{esc(alt)}" decoding="async" {extra}>'
    card=lambda i,p: f'<button class="pcard dcard{" wide" if i>=3 else ""}" type="button" data-i="{i}" aria-pressed="{"true" if i==0 else "false"}"><span class="frame" data-g="{i+1}">{I(p["k"],p["alt"])}</span><div class="prow"><h3>{esc(p["n"])}</h3><span class="pr">₹{p["p"]}</span></div><p>{p["u"]}</p></button>'
    cards=''.join(card(i,p) for i,p in enumerate(PR))
    plist=''.join(f'<li><h3>{esc(p["n"])} ({p["u"]})</h3><p>{esc(p["d"])} Price ₹{p["p"]}.</p></li>' for p in PR)
    ml=''.join(f'<li><button type="button" data-i="{i}" aria-pressed="{"true" if i==0 else "false"}">{m["t"]}</button></li>' for i,m in enumerate(MO))
    mp=''.join(f'<div class="mm-img">{I(m["k"],m["alt"])}</div>' for m in MO)
    mc=''.join(f'<div class="mcx{" on" if i==0 else ""}"><h3>{m["t"]}</h3><p>{esc(m["d"])}</p><a class="link" href="#range" data-p="{m["p"]}">See {esc(PR[m["p"]]["n"])}</a></div>' for i,m in enumerate(MO))
    faq=''.join(f'<div><dt>{esc(q)}</dt><dd>{esc(a)}</dd></div>' for q,a in FAQ)
    arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>'
    slides=''.join(f'<article class="hs{" on" if i==0 else ""}" role="group" aria-roledescription="slide" aria-label="{i+1} of {len(SLIDES)}"{" aria-hidden=\"false\"" if i==0 else " aria-hidden=\"true\""}><div class="hs-prod">{I(s["k"],s["alt"],eager=(i==0))}</div><div class="hs-copy"><p class="hn">{esc(PR[s["pi"]]["n"])}</p><span class="hp">₹{PR[s["pi"]]["p"]} / {PR[s["pi"]]["u"]}</span><a href="#range" data-p="{s["pi"]}">See the range{arrow}</a></div></article>' for i,s in enumerate(SLIDES))
    tabs=''.join(f'<button type="button" role="tab" aria-selected="{"true" if i==0 else "false"}" data-i="{i}">{s["tab"]}</button>' for i,s in enumerate(SLIDES))
    return f'''<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><symbol id="mk" viewBox="0 0 64 62">{MARK}</symbol></svg>
<header class="nav"><div class="wrap nav-in"><a class="skip" href="#main">Skip to content</a><a class="logo" href="#hero" aria-label="Vaigai Milk, home"><svg viewBox="0 0 64 62" aria-hidden="true"><use href="#mk"/></svg><span><b>Vaigai Milk</b></span></a>
<nav class="nav-links" aria-label="Primary"><a href="#range">Range and prices</a><a href="#moments">Through the day</a><a href="#faq">Delivery questions</a><a href="account.html">Account</a></nav>
<div class="nav-tools"><button id="themebtn" class="icon-btn" type="button" aria-label="Switch to dark mode" aria-pressed="false"><svg class="ic-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="ic-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>
<button id="langbtn" class="icon-btn" type="button" aria-label="தமிழில் பார்க்க. View in Tamil" lang="ta">தமிழ்</button>
<button id="cartbtn" type="button" aria-label="Open basket"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><span class="cw">Open basket</span>&nbsp;(<span id="cc">0</span>)</button></div></div></header>
<main id="main">
<section id="hero" aria-labelledby="h-hero"><div class="wrap">
 <div class="hero-text">
  <div class="hero-head enter-up"><h1 id="h-hero">Milk, curd and ghee from Madurai</h1><div class="hero-side"><p class="lead">Fresh from the farms around the city, chilled and at your door by 5:30 in the morning.</p><div class="btn-row"><a class="btn btn--primary" href="#range">Start a daily delivery {arrow}</a><a class="btn btn--secondary" href="#range">See the range</a></div></div></div>
  <div class="hslides">{slides}</div>
  <div class="hero-ctl enter-up"><div class="htabs" role="tablist" aria-label="Choose a product">{tabs}</div><div class="har"><button class="ar" id="hprev" type="button" aria-label="Previous product">&#8592;</button><button class="ar" id="hnext" type="button" aria-label="Next product">&#8594;</button></div></div>
 </div>
</div></section>
<section id="intro" class="section" style="--h:1" aria-labelledby="h-intro"><div class="wrap">
 <div class="ig">
  <div class="icopy">
   <div><p class="label">The dairy</p><h2 id="h-intro">Milk from farms around Madurai</h2><p class="lead" style="margin-top:16px">Small herds, one dairy, one morning route. Every bottle is chilled, tested and sealed before it leaves us, and nothing is added to it.</p></div>
   <ul class="facts"><li><b>5:30</b><span>At your door every morning</span></li><li><b>4°C</b><span>Chilled within hours of milking</span></li><li><b>3</b><span>Checks on every batch</span></li></ul>
  </div>
  <div class="frame iph">{I('cows','Cows grazing in front of the Vaigai Milk dairy in the early morning light')}</div>
 </div>
</div></section>
<section id="story" class="section" style="--h:1" aria-labelledby="h-story"><div class="wrap">
 <div class="sg">
  <div class="scopy"><div><p class="label">One morning</p><h2 id="h-story">Milk from farm to doorstep in one morning</h2></div>
   <ol class="steps"><li><em>01</em><div><h3>Milk drawn before sunrise</h3><p>Herds graze the fields around Madurai. Milking runs to a routine we check by hand.</p></div></li>
   <li><em>02</em><div><h3>Chilled and sealed at the dairy</h3><p>Every batch is tested, cooled to 4°C and sealed before the day warms up.</p></div></li>
   <li><em>03</em><div><h3>On your doorstep by 5:30</h3><p>Glass bottles arrive cold, in time for the first coffee of the day.</p></div></li></ol>
  </div>
  <div class="frame sph">{I('farm','Aerial view of a green dairy farm at sunset with cattle grazing and rocky hills behind')}</div>
 </div>
</div></section>
<section id="beyond" class="section" style="--h:1" aria-labelledby="h-beyond"><div class="wrap">
 <div class="bg2col"><div class="bcopy"><div><p class="label">Also from the same milk</p><h2 id="h-beyond">Paneer, ghee and curd</h2><p class="lead" style="margin-top:16px">The same milk, made into the things a Madurai kitchen runs on: paneer for the week, ghee for pongal, curd set in a clay pot.</p></div>
 <div class="btn-row"><a class="btn btn--primary" href="#range">See the range {arrow}</a></div></div>
 <div class="bstage">{CT('combo','Vaigai paneer, ghee and set curd')}</div></div>
</div></section>
<section id="range" class="section" style="--h:1" aria-labelledby="h-range"><div class="wrap">
 <div class="rhead"><h2 id="h-range">The range and prices</h2>
 <div class="rbar" aria-live="polite"><div class="who">
  <div class="rline"><h3 id="pn1">{PR[0]["n"]}</h3><span class="meta" id="pt1">{PR[0]["ta"]} · {PR[0]["u"]}</span></div>
  <span class="pr" id="pp1">₹{PR[0]["p"]}</span>
  <p id="pd1">{esc(PR[0]["d"])}</p>
  <div class="acts"><button class="ar" id="cp" type="button" aria-label="Previous product">&#8592;</button><button class="btn btn--primary" id="addb" type="button">Add to basket</button><button class="ar" id="cnx" type="button" aria-label="Next product">&#8594;</button></div>
 </div></div></div>
 <div class="rgrid" id="dc" role="group" aria-label="Six Vaigai Milk products">{cards}</div>
 <ul class="sr">{plist}</ul>
</div></section>
<section id="moments" class="section" style="--h:1" aria-labelledby="h-moments"><div class="wrap">
 <div class="mm"><div class="mcopy"><h2 id="h-moments">Milk, curd and ghee through the day</h2><ul id="ml">{ml}</ul></div>
 <div class="mpic"><div id="mp">{mp}</div><div id="mcap">{mc}</div></div></div>
</div></section>
<section id="quality" class="section" style="--h:1" aria-labelledby="h-quality"><div class="wrap">
 <div class="qg"><div class="qcopy"><div><p class="label">Checks</p><h2 id="h-quality">Every batch of milk tested before it travels</h2><p class="lead" style="margin-top:16px">Checked at the farm, at the chilling centre and again at the dairy. If a batch is not right, it does not leave Madurai.</p></div>
 <ul class="stats"><li><b data-count="4">4</b><span>°C within hours of milking</span></li><li><b data-count="3">3</b><span>Checks on every batch</span></li><li><b data-count="0">0</b><span>Preservatives added</span></li></ul></div>
 <div class="frame qimg">{I('dairy','Vaigai Milk dairy shed at sunrise with grazing cows and a Madurai temple tower in the mist')}</div></div>
</div></section>
<section id="faq" class="section" style="--h:1" aria-labelledby="h-faq"><div class="wrap">
 <div><p class="label">Questions</p><h2 id="h-faq">Delivery questions</h2></div>
 <dl class="faqs">{faq}</dl>
 <p class="faqnote">Still not sure? <a class="link" href="https://wa.me/{SITE['wa']}?text=Hi%20Vaigai%20Milk%2C%20I%20have%20a%20question" target="_blank" rel="noopener" data-track="whatsapp_faq">Message us on WhatsApp</a></p>
</div></section>
<section id="cta" class="section" style="--h:1" aria-labelledby="h-cta"><div class="wrap">
 <div class="cg"><div class="ccopy"><div><p class="label">Tomorrow morning</p><h2 id="h-cta">Fresh milk at your door tomorrow morning</h2></div>
  <div id="basket" aria-live="polite"></div>
  <div class="acct-box"><div><b>Manage your daily plan</b><p>Sign in with a WhatsApp OTP to pause, skip before 9 PM, or repeat any order.</p></div><a class="btn acct-btn" href="account.html">Open my account</a></div>
  <div class="btn-row"><a class="btn btn--primary" href="#range">Start a daily delivery {arrow}</a></div></div>
  <div class="frame cph">{I('family','The Vaigai Milk range of bottles, packs, ghee, paneer and curd')}</div></div>
</div></section>
</main>
<footer class="closing"><div class="wrap">
 <div class="fmain">
  <div class="fclose"><p class="label">Tomorrow morning</p><h2>Fresh milk at your door before the first coffee</h2><div class="btn-row"><a class="btn btn--primary" href="https://wa.me/{SITE['wa']}" target="_blank" rel="noopener" data-track="whatsapp_close">Order on WhatsApp</a><a class="btn btn--secondary" href="tel:{SITE['phone'].replace(' ','')}">Call {SITE['phone']}</a></div></div>
  <div class="fcols">
  <div class="fcol"><a class="logo" href="#hero" aria-label="Vaigai Milk, back to top"><svg viewBox="0 0 64 62" aria-hidden="true"><use href="#mk"/></svg><span><b>Vaigai Milk</b></span></a><p style="margin-top:14px;max-width:26ch">Fresh milk, curd, ghee, butter and paneer from Madurai, Tamil Nadu.</p></div>
  <div class="fcol"><p class="fh">Visit</p><address>{SITE['street']}<br>{SITE['city']}, {SITE['state']}<br><a href="https://www.google.com/maps/search/?api=1&amp;query=Goripalayam+Madurai" target="_blank" rel="noopener">Open in Google Maps</a></address></div>
  <div class="fcol"><p class="fh">Hours</p><p>Delivery daily by 5:30 AM<br>Orders 6 AM to 9 PM<br><a href="https://wa.me/{SITE['wa']}" target="_blank" rel="noopener" data-track="whatsapp_footer">Order on WhatsApp</a></p></div>
  <div class="fcol"><p class="fh">Contact</p><p><a href="tel:{SITE['phone'].replace(' ','')}">Call us</a><br><a href="mailto:{SITE['email']}">Email us</a></p></div>
  </div>
  <p class="fmark" aria-hidden="true">Vaigai Milk</p>
 </div>
 <div class="flegal">
  <nav class="fareas" aria-label="Delivery areas"><p class="fh">Delivery areas</p><ul>{"".join(f'<li><a href="/{u}/">{n}</a></li>' for n,u in AREA_LINKS)}</ul></nav>
  <div class="fmeta"><div class="flinks"><a href="ta/" lang="ta">தமிழ்</a><a href="recipes/">Recipes</a><a href="#story">Our story</a><a href="#range">Products</a><a href="#faq">FAQ</a></div><p class="legal">© Vaigai Milk, Madurai. All rights reserved.</p></div>
 </div>
</div></footer>'''

def jsonld():
    base=PROD_DOMAIN
    org={"@context":"https://schema.org","@type":["Organization","LocalBusiness"],"@id":base+"#org","name":"Vaigai Milk","url":base,"logo":base+"images/"+LOGOF,"image":base+"images/"+OGF,
     "description":"Fresh farm milk, curd, ghee, butter and paneer from Madurai, Tamil Nadu, delivered to your door by 5:30 AM.","telephone":SITE['phone'],"email":SITE['email'],
     "address":{"@type":"PostalAddress","streetAddress":SITE['street'],"addressLocality":SITE['city'],"addressRegion":SITE['state'],"addressCountry":"IN"},
     "areaServed":[{"@type":"City","name":"Madurai"}]+[{"@type":"Place","name":a+", Madurai"} for a in ["Anna Nagar","KK Nagar","Teppakulam","Goripalayam","Thirunagar","Tallakulam"]],"hasMap":"https://www.google.com/maps/search/?api=1&query=Madurai+Tamil+Nadu","contactPoint":{"@type":"ContactPoint","telephone":SITE["phone"],"contactType":"customer service","areaServed":"IN","availableLanguage":["English","Tamil"]},"openingHoursSpecification":[{"@type":"OpeningHoursSpecification","dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],"opens":"06:00","closes":"21:00"}],"priceRange":"₹","sameAs":["https://instagram.com/vaigaimilk","https://facebook.com/vaigaimilk","https://youtube.com/@vaigaimilk"]}
    site={"@context":"https://schema.org","@type":"WebSite","name":"Vaigai Milk","url":base,"inLanguage":["en-IN","ta-IN"]}
    items={"@context":"https://schema.org","@type":"ItemList","name":"Vaigai Milk products","itemListElement":[{"@type":"ListItem","position":i+1,"item":{"@type":"Product","name":p['n'],"description":p['d'],"image":base+f"images/{FN.get(p['k'],p['k'])}.webp","sku":"VGM-"+p['k'].upper()+"-"+p['u'].replace(' ',''),"category":"Dairy products","brand":{"@type":"Brand","name":"Vaigai Milk"},"offers":{"@type":"Offer","priceCurrency":"INR","price":str(p['p']),"availability":"https://schema.org/InStock","url":base+"#range"}}} for i,p in enumerate(PR)]}
    faq={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in FAQ]}
    return ''.join(f'<script type="application/ld+json">{json.dumps(x,ensure_ascii=False)}</script>\n' for x in (org,site,items,faq))

TITLE='Vaigai Milk | Fresh Milk, Curd, Ghee & Paneer in Madurai'
DESC='Vaigai Milk delivers fresh farm milk, set curd, ghee, butter and paneer across Madurai, Tamil Nadu. Chilled, sealed and at your door by 5:30 AM.'
FAV="data:image/svg+xml,"+__import__('urllib.parse',fromlist=['quote']).quote(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 62">{MARK}</svg>')

JS='\n'.join((REPO/p).read_text(encoding='utf-8') for p in ('frontend/website/src/js/app.js','frontend/assistant/brain.js','frontend/assistant/ui.js'))

def page(prod):
    b=body(prod)
    head=f'''<!DOCTYPE html>
<html lang="en-IN" data-type="product" data-radius="soft" data-buttons="arrow"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{TITLE}</title>
<meta name="description" content="{DESC}">
<meta name="page-type" content="product"><meta name="site-kind" content="other">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#faf9f5" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0a1f15" media="(prefers-color-scheme: dark)">
<meta name="geo.region" content="IN-TN"><meta name="geo.placename" content="Madurai">
<link rel="canonical" href="{PROD_DOMAIN}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Vaigai Milk"><meta property="og:locale" content="en_IN"><meta property="og:url" content="{PROD_DOMAIN}"><meta property="og:title" content="{TITLE}"><meta property="og:description" content="{DESC}"><meta property="og:image" content="{PROD_DOMAIN}images/{OGF}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Vaigai Milk glass bottle in a crown splash of fresh milk">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{TITLE}"><meta name="twitter:description" content="{DESC}"><meta name="twitter:image" content="{PROD_DOMAIN}images/{OGF}"><meta name="twitter:image:alt" content="Vaigai Milk glass bottle in a crown splash of fresh milk"><meta name="application-name" content="Vaigai Milk"><meta name="apple-mobile-web-app-title" content="Vaigai Milk"><meta name="format-detection" content="telephone=yes"><meta name="author" content="Vaigai Milk"><link rel="alternate" hreflang="en-in" href="{PROD_DOMAIN}"><link rel="alternate" hreflang="ta-in" href="{PROD_DOMAIN}ta/"><link rel="alternate" hreflang="x-default" href="{PROD_DOMAIN}">
{'<link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="manifest" href="site.webmanifest"><link rel="preload" as="image" href="'+HP+'" type="image/webp" fetchpriority="high">' if prod else '<link rel="icon" href="'+FAV+'">'}
<script>(function(){{var t;try{{t=localStorage.getItem('vaigai-theme')}}catch(e){{}}if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',t);try{{if(sessionStorage.getItem('vaigai-seen')==='1')document.documentElement.className='seen'}}catch(e){{}}}})()</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600&family=Hind+Madurai:wght@400;500&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600&family=Hind+Madurai:wght@400;500&display=swap"></noscript>
<script>window.VAIGAI_CONFIG={{gtm:"",ga4:"",pixel:"",assistantWebhook:"",orderWebhook:"",leadWebhook:"",statusWebhook:"",payWebhook:"",webhookKey:""}};</script>
<!-- ANALYTICS (optional): paste your Google Tag Manager or GA4 snippet here. Events are already pushed to window.dataLayer. -->
{jsonld()}<style>{CSS}</style>
<noscript><style>{NOGS('body')}</style></noscript></head><body>
'''
    imgjs=json.dumps({} if prod else IMGS)
    js=JS.replace('__IMG__',imgjs).replace('__PR__',json.dumps([{'n':p['n'],'ta':p['ta'],'u':p['u'],'p':p['p'],'d':p['d'],'nt':p['nt'],'dt':p['dt'],'k':p['k'],'sku':'VGM-'+p['k'].upper()+'-'+p['u'].replace(' ','')} for p in PR],ensure_ascii=False)).replace('__MO__',json.dumps([{'p':m['p']} for m in MO])).replace('__TA__',json.dumps(TA,ensure_ascii=False)).replace('__CUT__',json.dumps(CUT)).replace('__FNC__',json.dumps(FNC)).replace('__WA__',SITE['wa']).replace('__PROD__','true' if prod else 'false')
    SAFE='<script>setTimeout(function(){var h=document.getElementById("hero"),p=document.getElementById("pre");if(h)h.classList.add("ready");if(p)p.remove()},1200)</script>\n'
    return head+b+'\n'+SAFE+'<script>window.addEventListener("DOMContentLoaded",function(){'+js+'});</script>\n</body></html>'
