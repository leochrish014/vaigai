const TA = __TA__, CUT = __CUT__, FNC = __FNC__, IMG = __IMG__, PR = __PR__, MO = __MO__, WA = '__WA__', PROD = __PROD__;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(pointer:fine)').matches;
window.dataLayer = window.dataLayer || [];
const track = (e, p) => {
    try {
        dataLayer.push(Object.assign({ event: e }, p || {}));
    }
    catch (x) { }
};
/* ---- marketing: UTM capture, tag loader with consent, conversion events ---- */
const CFG = window.VAIGAI_CONFIG || {};
const UTM = (() => {
    let u = {};
    try {
        u = JSON.parse(sessionStorage.getItem('vaigai-utm') || '{}');
    }
    catch (e) { }
    try {
        new URLSearchParams(location.search).forEach((v, k) => {
            if (/^(utm_|gclid$|fbclid$)/.test(k))
                u[k] = v;
        });
        sessionStorage.setItem('vaigai-utm', JSON.stringify(u));
    }
    catch (e) { }
    return u;
})();
track('page_context', Object.assign({
    page_type: 'home', language: 'en'
}, UTM));

function loadTags() {
    if (CFG.gtm) {
        (function (w, d, s, l, i) {
            w[l] = w[l] || [];
            w[l].push({
                'gtm.start': Date.now(), event: 'gtm.js'
            });
            const f = d.getElementsByTagName(s)[0], j = d.createElement(s);
            j.async = true;
            j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i;
            f.parentNode.insertBefore(j, f);
        })(window, document, 'script', 'dataLayer', CFG.gtm);
    }
    if (CFG.ga4) {
        const g = document.createElement('script');
        g.async = true;
        g.src = 'https://www.googletagmanager.com/gtag/js?id=' + CFG.ga4;
        document.head.appendChild(g);
        window.gtag = function () {
            dataLayer.push(arguments);
        };
        gtag('js', new Date());
        gtag('config', CFG.ga4);
    }
    if (CFG.pixel) {
        !function (f, b, e, v, n, t, s) {
            if (f.fbq)
                return;
            n = f.fbq = function () {
                n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
            };
            if (!f._fbq)
                f._fbq = n;
            n.push = n;
            n.loaded = !0;
            n.version = '2.0';
            n.queue = [];
            t = b.createElement(e);
            t.async = !0;
            t.src = 'https://connect.facebook.net/en_US/fbevents.js';
            s = b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t, s);
        }(window, document, 'script');
        fbq('init', CFG.pixel);
        fbq('track', 'PageView');
    }
}
if (CFG.gtm || CFG.ga4 || CFG.pixel) {
    let c;
    try {
        c = localStorage.getItem('vaigai-consent');
    }
    catch (e) { }
    if (c === 'yes')
        loadTags();
    else if (c !== 'no') {
        const b = document.createElement('div');
        b.className = 'consent';
        b.setAttribute('role', 'region');
        b.setAttribute('aria-label', 'Cookie notice');
        b.innerHTML = '<p>We use cookies to measure visits and improve this site. Accept to allow analytics and ad measurement.</p><button class="y" type="button">Accept</button><button class="n" type="button">Decline</button>';
        document.body.appendChild(b);
        const done = v => {
            try {
                localStorage.setItem('vaigai-consent', v);
            }
            catch (e) { }
            b.remove();
            track('consent', { choice: v });
            if (v === 'yes')
                loadTags();
        };
        b.querySelector('.y').onclick = () => done('yes');
        b.querySelector('.n').onclick = () => done('no');
    }
}
$$('img[data-img]').forEach(i => {
    if (IMG[i.dataset.img])
        i.src = IMG[i.dataset.img];
});
const tick = f => (function l() {
    f();
    requestAnimationFrame(l);
})();
let lang = 'en', tr = [];
/* ---- theme (light / dark) ---- */
const tb = $('#themebtn');
function setTheme(t, user) {
    root.setAttribute('data-theme', t);
    tb.setAttribute('aria-pressed', String(t === 'dark'));
    tb.setAttribute('aria-label', lang === 'ta' ? (t === 'dark' ? 'ஒளிப் பயன்முறைக்கு மாற்று' : 'இருண்ட பயன்முறைக்கு மாற்று') : (t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'));
    if (user) {
        $$('meta[name=theme-color]').forEach(m => {
            m.removeAttribute('media');
            m.content = t === 'dark' ? '#0d2a1c' : '#f7f7f7';
        });
        try {
            localStorage.setItem('vaigai-theme', t);
        }
        catch (e) { }
        track('theme_toggle', { theme: t });
    }
}
setTheme(root.getAttribute('data-theme') || 'light', false);
tb.addEventListener('click', () => setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true));
/* ---- language: English / Tamil ---- */
const norm = s => s.replace(/\s+/g, ' ').trim();
{
    const els = $$('header *,main *,footer *');
    const keep = els.filter(el => {
        const k = norm(el.textContent);
        return TA[k] && ![...el.children].some(c => norm(c.textContent) === k);
    });
    tr = keep.map(el => ({
        el, en: el.innerHTML, ta: TA[norm(el.textContent)]
    }));
    window.__i18n = {
        matched: tr.length, keys: Object.keys(TA).length, missing: Object.keys(TA).filter(k => !tr.some(o => norm(o.el.textContent) === k))
    };
}
const lb = $('#langbtn');
function setLang(l, user) {
    lang = l;
    root.setAttribute('lang', l === 'ta' ? 'ta' : 'en-IN');
    tr.forEach(o => {
        o.el.innerHTML = l === 'ta' ? o.ta : o.en;
    });
    lb.textContent = l === 'ta' ? 'EN' : 'தமிழ்';
    lb.setAttribute('aria-label', l === 'ta' ? 'View in English' : 'தமிழில் பார்க்க. View in Tamil');
    lb.setAttribute('lang', l === 'ta' ? 'en' : 'ta');
    setTheme(root.getAttribute('data-theme') || 'light', false);
    if (typeof upd === 'function') {
        upd();
        paint();
    }
    if (user) {
        try {
            localStorage.setItem('vaigai-lang', l);
        }
        catch (e) { }
        track('language_toggle', { language: l });
    }
}
lb.addEventListener('click', () => {
    if (window.VAIGAI_ALT_URL) {
        track('language_toggle', { language: 'en' });
        location.href = window.VAIGAI_ALT_URL;
        return;
    }
    setLang(lang === 'ta' ? 'en' : 'ta', true);
});
const goTo = t => {
    if (!t)
        return;
    t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
};
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const t = $(a.getAttribute('href'));
    if (!t)
        return;
    e.preventDefault();
    goTo(t);
}));
$('#cartbtn').addEventListener('click', () => goTo($('#cta')));
/* ---- marketing events ---- */
document.addEventListener('click', e => {
    const a = e.target.closest('[data-track]');
    if (a)
        track(a.dataset.track);
    if (e.target.closest('#fab'))
        track('whatsapp_fab');
    const w = e.target.closest('a[href*="wa.me"]');
    if (w)
        track('generate_lead', Object.assign({
            method: 'whatsapp', location: w.id || w.dataset.track || 'link'
        }, UTM));
});
const hit = {};
addEventListener('scroll', () => {
    const d = Math.round((scrollY + innerHeight) / document.documentElement.scrollHeight * 100);
    [25, 50, 75, 100].forEach(m => {
        if (d >= m && !hit[m]) {
            hit[m] = 1;
            track('scroll_depth', { percent: m });
        }
    });
}, { passive: true });
/* ---- product range: a grid, one product selected ---- */
const N = PR.length, cards = $$('.dcard'), dc = $('#dc');
let cT = 0;
const cur = () => ((Math.round(cT) % N) + N) % N;
let lastView = -1, viewReady = false;
function upd() {
    const p = PR[cur()], t = lang === 'ta';
    if (viewReady && cur() !== lastView) {
        track('view_item', {
            item_name: p.n, price: p.p, currency: 'INR'
        });
    }
    lastView = cur();
    cards.forEach((c, i) => c.setAttribute('aria-pressed', String(i === cur())));
    $('#pn1').textContent = t ? p.nt : p.n;
    $('#pt1').textContent = p.ta + ' · ' + p.u;
    $('#pp1').textContent = '₹' + p.p;
    $('#pd1').textContent = t ? p.dt : p.d;
}
$('#cp').addEventListener('click', () => {
    cT = Math.round(cT) - 1;
    upd();
});
$('#cnx').addEventListener('click', () => {
    cT = Math.round(cT) + 1;
    upd();
});
dc.addEventListener('click', e => {
    const c = e.target.closest('.dcard');
    if (c) {
        cT = +c.dataset.i;
        upd();
    }
});
dc.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        cT = Math.round(cT) + (e.key === 'ArrowRight' ? 1 : -1);
        upd();
        cards[cur()].focus();
        e.preventDefault();
    }
});
upd();
viewReady = true;
/* ---- basket + WhatsApp order ---- */
const basket = {};
$('#addb').addEventListener('click', () => {
    const i = cur();
    basket[i] = (basket[i] || 0) + 1;
    paint();
    track('add_to_cart', {
        item_name: PR[i].n, price: PR[i].p, currency: 'INR'
    });
});
function paint() {
    const ks = Object.keys(basket), cnt = ks.reduce((a, k) => a + basket[k], 0), tot = ks.reduce((a, k) => a + basket[k] * PR[k].p, 0);
    $('#cc').textContent = cnt;
    const msg = 'Hi Vaigai Milk, I would like to order:\n' + ks.map(k => basket[k] + ' x ' + PR[k].n + ' (' + PR[k].u + ')').join('\n') + '\nTotal: Rs ' + tot + (UTM.utm_source ? '\nSource: ' + UTM.utm_source + (UTM.utm_campaign ? ' / ' + UTM.utm_campaign : '') : '');
    const t = lang === 'ta';
    $('#basket').innerHTML = ks.length ? `<ul>${ks.map(k => `<li><span>${basket[k]} × ${t ? PR[k].nt : PR[k].n} (${PR[k].u})</span><b>₹${basket[k] * PR[k].p}</b></li>`).join('')}</ul><div class="bt"><b>${t ? 'மொத்தம்' : 'Total'} ₹${tot}</b><a class="btn wa mag" id="wao" target="_blank" rel="noopener" href="https://wa.me/${WA}?text=${encodeURIComponent(msg)}">${t ? 'வாட்ஸ்அப்பில் ஆர்டர் செய்' : 'Order on WhatsApp'}</a><button class="btn" id="aco" type="button">${t ? 'உதவியாளருடன் முடி' : 'Checkout with assistant'}</button></div>` : `<p>${t ? 'உங்கள் கூடை காலியாக உள்ளது. மேலே உள்ள பொருட்களிலிருந்து சேர்க்கவும்.' : 'Your basket is empty. Add something from the products above.'}</p>`;
    const w = $('#wao');
    if (w)
        w.addEventListener('click', () => track('begin_checkout', {
            value: tot, currency: 'INR'
        }));
}
paint();
/* ---- moments ---- */
const mb = $$('#ml button'), mi = $$('#mp img'), mc = $$('.mcx');
function setM(i) {
    mb.forEach((b, k) => {
        b.classList.toggle('on', k === i);
        b.setAttribute('aria-pressed', String(k === i));
    });
    mi.forEach((im, k) => im.classList.toggle('on', k === i));
    mc.forEach((c, k) => c.classList.toggle('on', k === i));
}
$('#ml').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b)
        setM(+b.dataset.i);
});
$('#ml').addEventListener('pointerover', e => {
    const b = e.target.closest('button');
    if (b && fine)
        setM(+b.dataset.i);
});
$('#mcap').addEventListener('click', e => {
    const a = e.target.closest('[data-p]');
    if (a) {
        cT = +a.dataset.p;
        upd();
        track('moment_cta');
    }
});
setM(0);
{
    let sl;
    try {
        sl = localStorage.getItem('vaigai-lang');
    }
    catch (e) { }
    if (window.VAIGAI_FORCE_LANG)
        sl = window.VAIGAI_FORCE_LANG;
    else if (sl !== 'ta' && sl !== 'en')
        sl = (navigator.language || '').toLowerCase().startsWith('ta') ? 'ta' : 'en';
    if (sl === 'ta')
        setLang('ta', false);
}
/* ---- hero carousel ---- */
const hero = $('#hero'), hs = $$('.hs'), hbg = $$('.hbgc'), ht = $$('.htabs button'), HN = hs.length;
let hi = 0, htimer, hpause = false;
function hRestart() {
    /* manual only: the hero never changes under the reader */
    clearTimeout(htimer);
}
function hGo(i, dir) {
    i = (i + HN) % HN;
    if (i === hi)
        return;
    hero.setAttribute('data-dir', dir || (i > hi ? 'next' : 'prev'));
    const old = hs[hi];
    old.classList.remove('on');
    old.classList.add('out');
    setTimeout(() => old.classList.remove('out'), 1400);
    hbg[hi]?.classList.remove('on');
    hi = i;
    hs[i].classList.add('on');
    hs[i].classList.remove('out');
    hbg[i]?.classList.add('on');
    ht.forEach((b, k) => {
        b.setAttribute('aria-selected', String(k === i));
        b.tabIndex = k === i ? 0 : -1;
    });
    hs.forEach((s, k) => k === i ? s.removeAttribute('aria-hidden') : s.setAttribute('aria-hidden', 'true'));
    track('hero_slide', { slide: i + 1 });
    hRestart();
}
function heroReady() {
    hero.classList.add('ready');
    hRestart();
}
ht.forEach((b, k) => {
    b.tabIndex = k === 0 ? 0 : -1;
    b.addEventListener('click', () => hGo(k));
    b.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            const n = (k + (e.key === 'ArrowRight' ? 1 : -1) + HN) % HN;
            hGo(n);
            ht[n].focus();
            e.preventDefault();
        }
    });
});
$('#hprev').addEventListener('click', () => hGo(hi - 1, 'prev'));
$('#hnext').addEventListener('click', () => hGo(hi + 1, 'next'));
const pauseH = p => {
    hpause = p;
    hero.classList.toggle('paused', p);
    if (p)
        clearTimeout(htimer);
    else {
        const a = ht[hi];
        a.setAttribute('aria-selected', 'false');
        void a.offsetWidth;
        a.setAttribute('aria-selected', 'true');
        hRestart();
    }
};
hero.addEventListener('pointerenter', () => {
    if (fine)
        pauseH(true);
});
hero.addEventListener('pointerleave', () => {
    if (fine)
        pauseH(false);
});
hero.addEventListener('focusin', () => pauseH(true));
hero.addEventListener('focusout', () => pauseH(false));
document.addEventListener('visibilitychange', () => {
    if (document.hidden)
        clearTimeout(htimer);
    else if (!hpause)
        hRestart();
});
let sx = null;
$('.hslides').addEventListener('pointerdown', e => {
    if (!e.target.closest('a,button'))
        sx = e.clientX;
});
addEventListener('pointerup', e => {
    if (sx !== null && Math.abs(e.clientX - sx) > 50)
        hGo(hi + (e.clientX < sx ? 1 : -1), e.clientX < sx ? 'next' : 'prev');
    sx = null;
});
$$('.hs-copy a[data-p]').forEach(a => a.addEventListener('click', () => {
    cT = +a.dataset.p;
    upd();
}));
/* ---- entrance, counters (nothing moves on scroll) ---- */
function enterHero() {
    heroReady();
    requestAnimationFrame(() => hero && hero.classList.add('ready'));
}
if (document.readyState === 'complete')
    enterHero();
else
    addEventListener('load', enterHero);
setTimeout(enterHero, 1400); /* the hero is never left hidden */


/* figures count once, when the row is first seen */
const counters = $$('[data-count]');
if (counters.length) {
    const run = el => {
        const v = +el.dataset.count;
        if (reduce) {
            el.textContent = v;
            return;
        }
        const t0 = performance.now();
        const step = now => {
            const k = Math.min(1, (now - t0) / 1500);
            el.textContent = Math.round(v * (1 - Math.pow(1 - k, 3)));
            if (k < 1)
                requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) {
            run(e.target);
            io.unobserve(e.target);
        }
    }));
    counters.forEach(el => io.observe(el));
}

