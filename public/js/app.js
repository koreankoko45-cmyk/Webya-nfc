/* WEBYA NFC — storefront (Français / العربية) */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const app = $('#app');

  /* ---------------- Language ---------------- */
  let lang = localStorage.getItem('webya_lang') === 'ar' ? 'ar' : 'fr';
  const T = () => window.I18N[lang];
  const t = (key) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), T()) ?? key;
  const tr = (obj) => (obj && typeof obj === 'object' ? (obj[lang] || obj.fr) : obj); // product fields {fr, ar}
  const money = (n) => `<span dir="ltr" class="nowrap">${Number(n).toLocaleString('fr-MA', { maximumFractionDigits: 2 })}</span> ${t('cur')}`;
  const ltr = (s) => `<span dir="ltr" class="nowrap">${esc(s)}</span>`;

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    $$('.lang-switch button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  }
  $$('.lang-switch button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.lang === lang) return;
    lang = b.dataset.lang; localStorage.setItem('webya_lang', lang);
    applyLang(); if (store) { renderChrome(); render(false); }
  }));

  /* ---------------- Icons ---------------- */
  const I = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
    cash: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M7 9v.01M17 15v.01"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
    nfc: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round"><path d="M8 8.5a5 5 0 0 1 0 7M11.5 6a8.5 8.5 0 0 1 0 12M15 3.5a12 12 0 0 1 0 17"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.8 6.6 19.6l1.1-6L3.2 9.4l6.1-.8z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4" stroke-linecap="round"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1.2 11.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
  };
  const icon = (name, size = 20) => I[name].replace('<svg', `<svg width="${size}" height="${size}" stroke="currentColor"`);

  /* ---------------- State ---------------- */
  let store = null;
  const MAX_QTY = 50;
  const getQty = () => { try { return JSON.parse(sessionStorage.getItem('webya_qty')) || {}; } catch { return {}; } };
  const setQty = (q) => sessionStorage.setItem('webya_qty', JSON.stringify(q));
  const getForm = () => { try { return JSON.parse(sessionStorage.getItem('webya_form')) || {}; } catch { return {}; } };
  const waLink = (num, text) => `https://wa.me/${String(num).replace(/\D/g, '').replace(/^0/, '212')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
  const fmtPhone = (n) => { const d = String(n || '').replace(/\D/g, ''); return d.length === 10 ? d.replace(/(\d{2})(?=\d)/g, '$1 ') : n; };
  const deliveryLine = () => `<span dir="ltr" class="nowrap">0</span> ${t('dh')}`;
  const deliveryNote = () => `<div class="delivery-note" dir="ltr">${esc(store.deliveryNote)}</div>`;

  /* ---------------- Router ---------------- */
  function navigate(url, replace = false) {
    if (replace) history.replaceState({}, '', url); else history.pushState({}, '', url);
    render();
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-link]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const url = new URL(a.href, location.origin);
    if (url.origin !== location.origin) return;
    e.preventDefault();
    closeMenu();
    if (url.pathname === location.pathname && url.hash) {
      history.pushState({}, '', url.pathname + url.hash); scrollToHash(url.hash); return;
    }
    navigate(url.pathname + url.search + url.hash);
  });
  window.addEventListener('popstate', () => render());
  function scrollToHash(hash) {
    const el = hash && document.getElementById(hash.slice(1));
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - (el.id === 'marquee' ? 0 : 40), behavior: 'smooth' }); else window.scrollTo(0, 0);
  }

  function render(scroll = true) {
    if (!store) return;
    const { pathname, hash } = new URL(location.href);
    let m;
    resetMotion();
    document.body.classList.remove('sticky-on');
    closeMenu();
    document.title = t('title');
    if (pathname === '/') renderHome();
    else if ((m = pathname.match(/^\/produit\/([\w-]+)$/))) renderProduct(m[1]);
    else if (pathname === '/commande') renderOrder();
    else if ((m = pathname.match(/^\/merci\/([\w-]+)$/))) renderDone(m[1]);
    else renderNotFound();
    forceSolid = !!(pathname.startsWith('/merci') || !app.querySelector('.dark'));
    bindReveal(); onScroll();
    if (!scroll) return;
    if (hash) requestAnimationFrame(() => scrollToHash(hash)); else window.scrollTo(0, 0);
  }

  function productTile(p, i = 0, opts = {}) {
    const tagline = t('tagline')[p.id] || '';
    return `
      <article class="tile rv d${i + 1}" data-tile>
        <a class="tile-media" href="/produit/${esc(p.slug)}" data-link aria-label="${esc(tr(p.name))}">
          <span class="tile-badge">${esc(t('collection.edition'))}</span>
          <img src="${esc(p.images[0] || '/images/logo.svg')}" alt="${esc(tr(p.name))}" loading="${opts.eager ? 'eager' : 'lazy'}" decoding="async" width="1000" height="1000">
          ${p.images[1] ? `<img class="alt" src="${esc(p.images[1])}" alt="" loading="lazy" decoding="async">` : ''}
        </a>
        <div class="tile-body">
          <div>
            <h3>${esc(tr(p.name))}</h3>
            <div class="tile-meta"><span class="sw" style="background:${esc(p.colorHex)}"></span>${esc(tr(p.color))}${tagline ? ` · ${esc(tagline)}` : ''}</div>
          </div>
          <div class="tile-price gold-text">${money(p.price)}</div>
          <div class="tile-actions">
            <a class="btn btn-glass" href="/produit/${esc(p.slug)}" data-link>${esc(t('collection.discover'))}</a>
            <button class="btn btn-gold" data-quick="${esc(p.id)}">${esc(t('collection.order'))} <span class="arrow">→</span></button>
          </div>
        </div>
      </article>`;
  }

  function quickOrder(id, qty = 1) {
    const q = getQty(); q[id] = Math.max(q[id] || 0, qty); setQty(q); navigate('/commande');
  }

  function renderHome() {
    const P = store.products;
    const mq = t('marquee').map(x => `<span>${esc(x)}</span>`).join('');
    const B = t('bento');
    app.innerHTML = `
      <section class="hero dark grain">
        <div class="hero-grid" aria-hidden="true"></div>
        <div class="container hero-copy">
          <span class="pill"><i></i>${esc(t('hero2.pill'))}</span>
          <h1 class="slogan-xl" aria-label="WE MAKE IT SIMPLE."><span class="line"><span>We make</span></span><span class="line"><span>it <span class="gold-text">simple.</span></span></span></h1>
          <p class="hero-sub">${esc(t('hero2.sub'))}</p>
          <div class="hero-ctas">
            <a href="/#collection" class="btn btn-gold btn-lg" data-link>${esc(t('hero2.cta'))} <span class="arrow">→</span></a>
            <a href="/commande" class="btn btn-glass btn-lg" data-link>${esc(t('hero2.cta2'))}</a>
          </div>
        </div>
        <div class="stage" aria-hidden="true">
          <div class="halo"></div>
          <div class="float float-bracelet" data-par="-0.06"><img src="/images/products/hero-bracelet.svg" alt="" fetchpriority="high" width="1000" height="1000"></div>
          <div class="float float-card" data-par="0.1"><img src="/images/products/hero-card.svg" alt="" fetchpriority="high" width="1000" height="1000"></div>
        </div>
        <div class="container hero-meta">
          <span class="hm-hide">${I.truck} ${esc(t('hero.t1'))}</span>
          <a href="/#marquee" data-link class="scroll-cue" aria-label="${esc(t('hero2.scroll'))}"></a>
          <span class="hm-hide">${I.cash} ${esc(t('hero.t2'))}</span>
        </div>
      </section>

      <div class="marquee" id="marquee" aria-hidden="true"><div class="marquee-track">${mq}${mq}</div></div>

      <section class="collection sec" id="collection">
        <div class="container">
          <div class="sec-head">
            <div class="rv">
              <span class="kicker">${esc(t('collection.kicker'))}</span>
              <h2 class="h-lg" style="color:#fff;max-width:760px">${esc(t('collection.title'))}</h2>
            </div>
            <p class="lead rv d1" style="max-width:380px">${esc(t('collection.lead'))}</p>
          </div>
          <div class="tiles">${P.map((p, i) => productTile(p, i)).join('')}</div>
          <div class="delivery-strip rv">${I.truck}<span><b>${esc(t('order.delivery'))} : ${deliveryLine()}</b> — <bdi dir="ltr">${esc(store.deliveryNote)}</bdi></span></div>
        </div>
      </section>

      <section class="statement sec" id="comment">
        <div class="container">
          <span class="kicker rv">${esc(t('statement.kicker'))}</span>
          <p class="big" id="bigText" style="margin-top:.4em">${t('statement.lines').map((l, i, a) => `<span class="${i === a.length - 1 ? 'g' : ''}">${esc(l)}</span>`).join('')}</p>
          <div class="steps">
            ${t('how.s').map(([h, p], i) => `<div class="step rv d${i + 1}"><span class="n">0${i + 1}</span><div class="ic">${I[['bag', 'edit', 'phone', 'nfc'][i]]}</div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}
          </div>
        </div>
      </section>

      <section class="why sec">
        <div class="container">
          <div class="sec-head center rv"><span class="kicker">${esc(B.kicker)}</span><h2 class="h-lg">${esc(B.title)}</h2></div>
          <div class="bento">
            <div class="cell feature-lg rv"><span class="glow"></span><span class="ic">${I.cash}</span><h3>${esc(B.big[0])}</h3><p>${esc(B.big[1])}</p></div>
            <div class="cell rv d1"><span class="ic">${I.phone}</span><h3>${esc(B.a[0])}</h3><p>${esc(B.a[1])}</p></div>
            <div class="cell rv d2"><span class="ic">${I.truck}</span><h3>${esc(B.b[0])}</h3><p>${esc(B.b[1])}</p></div>
            <div class="cell gold wide rv d3"><span class="ic">${I.chat}</span><h3>${esc(B.c[0])}</h3><p>${esc(B.c[1])}</p></div>
          </div>
        </div>
      </section>

      <section class="cta-final sec grain" id="contact">
        <div class="container">
          <span class="kicker rv">WEBYA NFC</span>
          <h2 class="h-xl rv d1">${esc(t('cta.title'))}</h2>
          <p class="lead rv d2" style="margin:0 auto">${esc(t('cta.text'))}</p>
          <div class="row rv d3">
            <a href="/commande" class="btn btn-gold btn-lg" data-link>${esc(t('nav.order'))} <span class="arrow">→</span></a>
            <a href="${waLink(store.whatsapp, t('contact.waMsg'))}" class="btn btn-whatsapp btn-lg" target="_blank" rel="noopener">${icon('chat', 18)} WhatsApp</a>
          </div>
          <p class="wa-line rv d4">${esc(t('cta.or'))} <a href="${waLink(store.whatsapp, t('contact.waMsg'))}" target="_blank" rel="noopener">${ltr(fmtPhone(store.whatsapp))}</a></p>
        </div>
      </section>`;
    bindTiles();
    bindStatement();
    bindParallax();
  }

  function renderProduct(slug) {
    const p = store.products.find(x => x.slug === slug);
    if (!p) return renderNotFound();
    document.title = `${tr(p.name)} — WEBYA NFC`;
    const images = p.images.length ? p.images : ['/images/logo.svg'];
    let cur = 0;
    const others = store.products.filter(x => x.id !== p.id);

    app.innerHTML = `
      <section class="pdp-wrap dark">
        <div class="container">
          <div class="crumbs-light"><a href="/#collection" data-link>${esc(t('product.back'))}</a></div>
          <div class="pdp">
            <div class="gallery">
              <div class="gallery-main">
                <img id="mainImg" src="${esc(images[0])}" alt="${esc(tr(p.name))}" width="1000" height="1000" fetchpriority="high">
                ${images.length > 1 ? `<button class="gallery-nav prev" aria-label="‹">${I.left}</button><button class="gallery-nav next" aria-label="›">${I.right}</button><div class="dots">${images.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>` : ''}
              </div>
              ${images.length > 1 ? `<div class="thumbs">${images.map((src, i) => `<button data-i="${i}" class="${i === 0 ? 'active' : ''}" aria-label="${i + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
            </div>
            <div class="pdp-info">
              <span class="kicker">${esc(t('collection.edition'))}</span>
              <h1>${esc(tr(p.name))}</h1>
              <div class="pdp-price"><span class="gold-text">${money(p.price)}</span></div>
              <p class="pdp-desc">${esc(tr(p.description))}</p>
              <div class="spec">
                <div><small>${esc(t('pdp.color'))}</small><b><span class="sw" style="background:${esc(p.colorHex)}"></span>${esc(tr(p.color))}</b></div>
                <div><small>${esc(t('pdp.tech'))}</small><b dir="ltr">${esc(t('pdp.techVal'))}</b></div>
              </div>
              <div class="buy" id="buyRow">
                <div class="qty"><button type="button" data-q="-1" aria-label="-">−</button><input id="qtyIn" type="number" min="1" max="${MAX_QTY}" value="1" aria-label="${esc(t('product.qty'))}"><button type="button" data-q="1" aria-label="+">+</button></div>
                <button class="btn btn-gold btn-lg" id="orderBtn">${esc(t('product.order'))} <span class="arrow">→</span></button>
              </div>
              <div class="delivery-box"><b>${esc(t('product.deliveryLabel'))} : ${deliveryLine()}</b>${deliveryNote()}</div>
              <div class="perks">${t('product.perks').map((txt, i) => `<div>${I[['truck', 'cash', 'chat', 'shield'][i]]} ${esc(txt)}</div>`).join('')}</div>
            </div>
          </div>
        </div>
      </section>
      ${others.length ? `<section class="also"><div class="container"><div class="sec-head rv"><div><span class="kicker">WEBYA NFC</span><h2 class="h-lg" style="color:#fff">${esc(t('pdp.also'))}</h2></div></div><div class="tiles">${others.map((o, i) => productTile(o, i)).join('')}</div></div></section>` : ''}
      <div class="sticky-buy" id="stickyBuy"><div><b>${esc(tr(p.name))}</b><br><span class="gold-text" style="font-weight:700">${money(p.price)}</span></div><button class="btn btn-gold btn-sm" id="stickyOrder">${esc(t('product.order'))}</button></div>`;

    const main = $('#mainImg');
    const setImg = (i) => {
      cur = (i + images.length) % images.length;
      main.classList.add('swap');
      setTimeout(() => { main.src = images[cur]; main.onload = () => main.classList.remove('swap'); if (main.complete) main.classList.remove('swap'); }, 180);
      $$('.thumbs button').forEach((b, j) => b.classList.toggle('active', j === cur));
      $$('.dots i').forEach((d, j) => d.classList.toggle('on', j === cur));
    };
    $$('.thumbs button').forEach(b => b.addEventListener('click', () => setImg(+b.dataset.i)));
    $('.gallery-nav.prev')?.addEventListener('click', () => setImg(cur - 1));
    $('.gallery-nav.next')?.addEventListener('click', () => setImg(cur + 1));
    // Swipe on touch screens
    let x0 = null;
    $('.gallery-main').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    $('.gallery-main').addEventListener('touchend', e => {
      if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) setImg(cur + ((dx < 0) !== (lang === 'ar') ? 1 : -1));
    });
    const qtyIn = $('#qtyIn');
    const clamp = (v) => Math.max(1, Math.min(MAX_QTY, Math.floor(Number(v) || 1)));
    $$('[data-q]').forEach(b => b.addEventListener('click', () => { qtyIn.value = clamp(+qtyIn.value + +b.dataset.q); }));
    qtyIn.addEventListener('change', () => { qtyIn.value = clamp(qtyIn.value); });
    const go = () => { const q = getQty(); q[p.id] = clamp(qtyIn.value); setQty(q); navigate('/commande'); };
    $('#orderBtn').addEventListener('click', go);
    $('#stickyOrder').addEventListener('click', go);
    // Mobile sticky buy bar when the main button is off-screen
    const sticky = $('#stickyBuy');
    observe(new IntersectionObserver(([en]) => { const on = !en.isIntersecting && en.boundingClientRect.top < 0; sticky.classList.toggle('show', on); document.body.classList.toggle('sticky-on', on && innerWidth <= 980); }), $('#buyRow'));
    bindTiles();
  }

  /* ---------------- Motion helpers ---------------- */
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let observers = [];
  let scrollFns = [];
  function observe(io, ...els) { els.forEach(el => el && io.observe(el)); observers.push(io); }
  function resetMotion() { observers.forEach(o => o.disconnect()); observers = []; scrollFns = []; }
  function bindReveal() {
    const els = $$('.rv', app);
    if (REDUCED || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver((ents) => ents.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    observe(io, ...els);
  }
  function bindTiles() {
    $$('[data-quick]', app).forEach(b => b.addEventListener('click', () => quickOrder(b.dataset.quick)));
    if (!matchMedia('(hover:hover)').matches) return;
    $$('[data-tile]', app).forEach(tile => tile.addEventListener('pointermove', (e) => {
      const r = tile.getBoundingClientRect();
      tile.style.setProperty('--mx', `${e.clientX - r.left}px`); tile.style.setProperty('--my', `${e.clientY - r.top}px`);
    }));
  }
  function bindStatement() {
    const spans = $$('#bigText span');
    if (REDUCED) { spans.forEach(s => s.classList.add('lit')); return; }
    scrollFns.push(() => spans.forEach(s => { s.classList.toggle('lit', s.getBoundingClientRect().top < innerHeight * .72); }));
  }
  function bindParallax() {
    if (REDUCED) return;
    const els = $$('[data-par]', app);
    scrollFns.push(() => { const y = scrollY; if (y > innerHeight * 1.2) return; els.forEach(el => { el.style.transform = `translate3d(0, ${y * +el.dataset.par}px, 0)`; }); });
  }
  let ticking = false, lastY = 0, forceSolid = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY, hdr = $('#hdr');
      hdr.classList.toggle('solid', y > 20 || forceSolid);
      hdr.classList.toggle('hide', y > 500 && y > lastY && !$('#mobileNav').classList.contains('open'));
      lastY = y;
      scrollFns.forEach(f => f());
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });

  function renderOrder() {
    document.title = `${t('order.title')} — WEBYA NFC`;
    const qty = getQty();
    const f = getForm();
    const cities = ['Casablanca', 'Rabat', 'Marrakech', 'Fès', 'Tanger', 'Agadir', 'Meknès', 'Oujda', 'Kénitra', 'Tétouan', 'Salé', 'Témara', 'Mohammedia', 'El Jadida', 'Béni Mellal', 'Nador', 'Safi', 'Khouribga', 'Laâyoune', 'Dakhla'];

    app.innerHTML = `
      <div class="page-head dark grain" style="position:relative"><div class="container"><span class="kicker">WEBYA NFC</span><h1>${esc(t('order.title'))}</h1></div></div>
      <div class="container cart-layout">
        <form class="checkout-form" id="coForm" novalidate>
          <div class="form-error" id="coErr" role="alert"></div>
          <h2>${esc(t('order.step1'))}</h2>
          <div class="pick-list" id="pickList">
            ${store.products.map(p => `
              <div class="pick${(qty[p.id] || 0) > 0 ? ' on' : ''}" data-id="${esc(p.id)}">
                <img src="${esc(p.images[0] || '/images/logo.svg')}" alt="">
                <div class="pick-info"><b>${esc(tr(p.name))}</b><small>${esc(t('products.color'))} : ${esc(tr(p.color))}</small><span class="price">${money(p.price)}</span></div>
                <div class="qty sm"><button type="button" data-d="-1" aria-label="-">−</button><input type="number" min="0" max="${MAX_QTY}" value="${qty[p.id] || 0}" aria-label="${esc(t('product.qty'))}"><button type="button" data-d="1" aria-label="+">+</button></div>
              </div>`).join('')}
          </div>
          <h2 style="margin-top:28px">${esc(t('order.step2'))}</h2>
          <div class="grid-2">
            <div class="field"><label for="f-name">${esc(t('order.name'))} *</label><input class="input" id="f-name" name="name" autocomplete="name" maxlength="100" value="${esc(f.name)}"><div class="err">${esc(t('order.errName'))}</div></div>
            <div class="field"><label for="f-phone">${esc(t('order.phone'))} *</label><input class="input" id="f-phone" name="phone" type="tel" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="${esc(t('order.phonePh'))}" maxlength="20" value="${esc(f.phone)}"><div class="err">${esc(t('order.errPhone'))}</div></div>
          </div>
          <div class="field"><label for="f-city">${esc(t('order.city'))} *</label><input class="input" id="f-city" name="city" list="cityList" autocomplete="address-level2" maxlength="80" value="${esc(f.city)}"><datalist id="cityList">${cities.map(c => `<option value="${c}">`).join('')}</datalist><div class="err">${esc(t('order.errCity'))}</div></div>
          <div class="field"><label for="f-address">${esc(t('order.address'))} *</label><textarea class="input" id="f-address" name="address" rows="3" autocomplete="street-address" maxlength="400" placeholder="${esc(t('order.addressPh'))}">${esc(f.address)}</textarea><div class="err">${esc(t('order.errAddress'))}</div></div>
          <button class="btn btn-whatsapp btn-block" type="submit" id="coSubmit">${icon('chat')} ${esc(t('order.submit'))}</button>
          <p class="note" style="justify-content:center">${I.shield}<span>${esc(t('order.noPay'))}</span></p>
        </form>
        <aside class="summary" id="summary"></aside>
      </div>`;

    const drawSummary = () => {
      const q = getQty();
      const lines = store.products.filter(p => (q[p.id] || 0) > 0).map(p => ({ p, qty: q[p.id], total: p.price * q[p.id] }));
      const sub = lines.reduce((s, l) => s + l.total, 0);
      $('#summary').innerHTML = `
        <h3>${esc(t('order.summary'))}</h3>
        <div class="sum-items">${lines.map(l => `<div class="sum-item"><img src="${esc(l.p.images[0])}" alt=""><div class="n"><bdi>${esc(tr(l.p.name))}</bdi> <bdi dir="ltr">× ${l.qty}</bdi><small>${esc(tr(l.p.color))}</small></div><b>${money(l.total)}</b></div>`).join('') || `<p class="muted">${esc(t('order.errProducts'))}</p>`}</div>
        <div class="sum-row"><span>${esc(t('order.subtotal'))}</span><span>${money(sub)}</span></div>
        <div class="sum-row"><span>${esc(t('order.delivery'))}</span><span>${deliveryLine()}</span></div>
        ${deliveryNote()}
        <div class="sum-row total"><span>${esc(t('order.total'))}</span><span>${money(sub)}</span></div>
        <div class="note">${I.cash}<span>${esc(t('order.payment'))}</span></div>`;
    };
    drawSummary();

    $$('.pick').forEach(row => {
      const inp = $('input', row);
      const set = (v) => {
        const n = Math.max(0, Math.min(MAX_QTY, Math.floor(Number(v) || 0)));
        inp.value = n; row.classList.toggle('on', n > 0);
        const q = getQty(); q[row.dataset.id] = n; setQty(q);
        $('#coErr').classList.remove('show'); drawSummary();
      };
      $$('[data-d]', row).forEach(b => b.addEventListener('click', () => set(+inp.value + +b.dataset.d)));
      inp.addEventListener('change', () => set(inp.value));
    });

    const form = $('#coForm');
    form.addEventListener('input', (e) => {
      if (e.target.closest('.pick')) return;
      sessionStorage.setItem('webya_form', JSON.stringify(Object.fromEntries(['name', 'phone', 'city', 'address'].map(k => [k, form.elements[k].value]))));
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = $('#coErr'); errBox.classList.remove('show');
      const data = Object.fromEntries(['name', 'phone', 'city', 'address'].map(k => [k, form.elements[k].value.trim()]));
      const q = getQty();
      const items = store.products.filter(p => (q[p.id] || 0) > 0).map(p => ({ productId: p.id, qty: q[p.id] }));
      const checks = {
        name: data.name.length >= 2,
        phone: /^(\+?212|0)[5-7]\d{8}$/.test(data.phone.replace(/[\s.-]/g, '')),
        city: data.city.length >= 2,
        address: data.address.length >= 5,
      };
      let first = null;
      Object.entries(checks).forEach(([k, ok]) => {
        form.elements[k].closest('.field').classList.toggle('error', !ok);
        if (!ok && !first) first = form.elements[k];
      });
      if (!items.length) {
        errBox.textContent = t('order.errProducts'); errBox.classList.add('show');
        errBox.scrollIntoView({ behavior: 'smooth', block: 'center' }); return;
      }
      if (first) { first.focus(); return; }

      const btn = $('#coSubmit'); btn.disabled = true; btn.textContent = t('order.sending');
      try {
        const res = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, items, lang }) });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(out.error || t('order.network'));
        sessionStorage.setItem('webya_last_order', JSON.stringify({
          ...out, customer: data,
          lines: items.map(i => { const p = store.products.find(x => x.id === i.productId); return { id: p.id, qty: i.qty, total: p.price * i.qty }; }),
        }));
        sessionStorage.removeItem('webya_qty');
        navigate(`/merci/${out.orderNumber}`);
      } catch (err) {
        errBox.textContent = err.message === 'Failed to fetch' ? t('order.network') : err.message;
        errBox.classList.add('show'); errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        btn.disabled = false; btn.innerHTML = `${icon('chat')} ${esc(t('order.submit'))}`;
      }
    });
  }

  function renderDone(num) {
    let o = null;
    try { o = JSON.parse(sessionStorage.getItem('webya_last_order')); } catch {}
    if (!o || o.orderNumber !== num) {
      app.innerHTML = `<div class="confirm"><h1>${esc(t('done.orderLabel'))} ${ltr(num)}</h1><p>${esc(t('done.lost'))}</p><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${waLink(store.whatsapp, `WEBYA NFC — ${num}`)}">${icon('chat')} ${esc(t('contact.wa'))}</a></div>`;
      return;
    }
    const first = o.customer.name.split(' ')[0];
    app.innerHTML = `
      <div class="confirm">
        <div class="check">${I.check}</div>
        <span class="eyebrow">${esc(t('done.orderLabel'))} ${ltr(o.orderNumber)}</span>
        <h1 style="margin-top:.4em">${esc(t('done.title')).replace('{name}', esc(first))}</h1>
        <p style="color:var(--muted)">${esc(t('done.ready'))} <b style="color:var(--purple-800)">${esc(t('done.last'))}</b> ${esc(t('done.lastText')).replace('{city}', `<b>${esc(o.customer.city)}</b>`)}</p>
        <a class="btn btn-whatsapp btn-big" href="${esc(o.whatsappUrl)}" target="_blank" rel="noopener">${icon('chat', 22)} ${esc(t('done.send'))}</a>
        <div class="summary" style="text-align:start;position:static">
          <h3>${esc(t('done.details'))}</h3>
          <div class="sum-items">${o.lines.map(l => { const p = store.products.find(x => x.id === l.id); return p ? `<div class="sum-item"><img src="${esc(p.images[0])}" alt=""><div class="n"><bdi>${esc(tr(p.name))}</bdi> <bdi dir="ltr">× ${l.qty}</bdi><small>${esc(tr(p.color))}</small></div><b>${money(l.total)}</b></div>` : ''; }).join('')}</div>
          <div class="sum-row"><span>${esc(t('order.subtotal'))}</span><span>${money(o.subtotal)}</span></div>
          <div class="sum-row"><span>${esc(t('order.delivery'))}</span><span>${deliveryLine()}</span></div>
          ${deliveryNote()}
          <div class="sum-row total"><span>${esc(t('order.total'))}</span><span>${money(o.total)}</span></div>
          <div class="sum-row" style="margin-top:8px"><span>${esc(t('done.deliverTo'))}</span><span style="text-align:end;color:var(--ink)">${esc(o.customer.name)}<br>${ltr(o.customer.phone)}<br>${esc(o.customer.address)}، ${esc(o.customer.city)}</span></div>
          <div class="note">${I.cash}<span>${esc(t('order.payment'))}</span></div>
        </div>
        <details style="margin-top:20px;text-align:start"><summary style="cursor:pointer;color:var(--violet-600);font-weight:600">${esc(t('done.preview'))}</summary><pre dir="auto">${esc(o.message)}</pre></details>
        <p style="margin-top:28px"><a href="/" class="link" data-link>${esc(t('done.back'))}</a></p>
      </div>`;
  }

  function renderNotFound() {
    app.innerHTML = `<div class="confirm"><h1>${esc(t('notFound.title'))}</h1><a class="btn btn-primary" href="/" data-link>${esc(t('notFound.back'))}</a></div>`;
  }

  /* ---------------- Header / footer ---------------- */
  function renderChrome() {
    $('#year').textContent = new Date().getFullYear();
    $('#footerProducts').innerHTML = store.products.map(p => `<li><a href="/produit/${esc(p.slug)}" data-link>${esc(tr(p.name))}</a></li>`).join('');
    $('#footerContact').innerHTML = `<li>WhatsApp : <a href="${waLink(store.whatsapp, t('contact.waMsg'))}" target="_blank" rel="noopener">${ltr(fmtPhone(store.whatsapp))}</a></li>`;
    const wa = $('#waFloat'); wa.href = waLink(store.whatsapp, t('contact.waMsg')); wa.hidden = false;
  }

  function closeMenu() { $('#mobileNav').classList.remove('open'); $('#menuToggle').setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }
  $('#menuToggle').addEventListener('click', () => {
    const open = $('#mobileNav').classList.toggle('open');
    $('#menuToggle').setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : '';
  });

  applyLang();
  fetch('/api/store', { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error(); return r.json(); })
    .then(data => { store = data; renderChrome(); render(); })
    .catch(() => { app.innerHTML = '<div class="loading">Erreur de chargement — رجاءً عاود حمّل الصفحة.</div>'; });
})();
