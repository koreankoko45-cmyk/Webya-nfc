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
    $('#navLinks').classList.remove('open');
    if (url.pathname === location.pathname && url.hash) {
      history.pushState({}, '', url.pathname + url.hash); scrollToHash(url.hash); return;
    }
    navigate(url.pathname + url.search + url.hash);
  });
  window.addEventListener('popstate', () => render());
  function scrollToHash(hash) {
    const el = hash && document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); else window.scrollTo(0, 0);
  }

  function render(scroll = true) {
    if (!store) return;
    const { pathname, hash } = new URL(location.href);
    let m;
    document.title = t('title');
    if (pathname === '/') renderHome();
    else if ((m = pathname.match(/^\/produit\/([\w-]+)$/))) renderProduct(m[1]);
    else if (pathname === '/commande') renderOrder();
    else if ((m = pathname.match(/^\/merci\/([\w-]+)$/))) renderDone(m[1]);
    else renderNotFound();
    if (!scroll) return;
    if (hash) requestAnimationFrame(() => scrollToHash(hash)); else window.scrollTo(0, 0);
  }

  /* ---------------- Components ---------------- */
  function productCard(p) {
    return `
      <article class="pcard pcard-lg">
        <a class="pimg" href="/produit/${esc(p.slug)}" data-link>
          <img src="${esc(p.images[0] || '/images/logo.svg')}" alt="${esc(tr(p.name))}" loading="lazy">
          ${p.images[1] ? `<img class="alt" src="${esc(p.images[1])}" alt="" loading="lazy">` : ''}
        </a>
        <div class="pbody">
          <h3><a href="/produit/${esc(p.slug)}" data-link>${esc(tr(p.name))}</a></h3>
          <div class="pcolor"><span class="sw" style="background:${esc(p.colorHex)}"></span>${esc(t('products.color'))} : ${esc(tr(p.color))}</div>
          <div class="pfoot">
            <span class="price">${money(p.price)}</span>
            <a class="btn btn-primary btn-sm" href="/produit/${esc(p.slug)}" data-link>${esc(t('products.view'))}</a>
          </div>
        </div>
      </article>`;
  }

  /* ---------------- Pages ---------------- */
  function renderHome() {
    const P = store.products;
    const [a, b] = [P.find(p => p.id === 'nfc-card') || P[0], P.find(p => p.id === 'nfc-bracelet') || P[1] || P[0]];
    app.innerHTML = `
      <section class="hero">
        <div class="container hero-inner">
          <div>
            <span class="eyebrow">${esc(t('hero.eyebrow'))}</span>
            <h1>${esc(t('hero.h1a'))}<br><em>${esc(t('hero.h1b'))}</em></h1>
            <p class="lead">${esc(t('hero.lead'))}</p>
            <div class="hero-ctas">
              <a href="/#produits" class="btn btn-gold" data-link>${esc(t('hero.cta'))}</a>
              <a href="/#comment" class="btn btn-ghost-light" data-link>${esc(t('hero.how'))}</a>
            </div>
            <div class="hero-trust">
              <span>${I.truck} ${esc(t('hero.t1'))}</span>
              <span>${I.cash} ${esc(t('hero.t2'))}</span>
              <span>${I.chat} ${esc(t('hero.t3'))}</span>
            </div>
          </div>
          <div class="hero-visual" aria-hidden="true">
            ${a ? `<img class="hv hv-1" src="${esc(a.images[0])}" alt="">` : ''}
            ${b ? `<img class="hv hv-2" src="${esc(b.images[0])}" alt="">` : ''}
            <div class="hero-tag"><span class="dot">${I.nfc}</span><span><b>${esc(t('hero.tag1'))}</b>${esc(t('hero.tag2'))}</span></div>
          </div>
        </div>
      </section>

      <section class="block alt" id="produits">
        <div class="container">
          <div class="section-head center">
            <span class="eyebrow">${esc(t('products.eyebrow'))}</span>
            <h2>${esc(t('products.title'))}</h2>
            <div class="gold-rule"></div>
          </div>
          <div class="products products-2">${P.map(productCard).join('')}</div>
          <div class="delivery-banner">${I.truck}<span><b>${esc(t('order.delivery'))} : ${deliveryLine()}</b> — <bdi dir="ltr">${esc(store.deliveryNote)}</bdi></span></div>
        </div>
      </section>

      <section class="block" id="comment">
        <div class="container">
          <div class="section-head center">
            <span class="eyebrow">${esc(t('how.eyebrow'))}</span>
            <h2>${esc(t('how.title'))}</h2>
            <p>${esc(t('how.sub'))}</p>
            <div class="gold-rule"></div>
          </div>
          <div class="steps">
            ${t('how.s').map(([h, p], i) => `<div class="step" data-n="0${i + 1}"><div class="ic">${I[['bag', 'edit', 'phone', 'nfc'][i]]}</div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}
          </div>
        </div>
      </section>

      <section class="block alt">
        <div class="container">
          <div class="section-head center">
            <span class="eyebrow">${esc(t('why.eyebrow'))}</span>
            <h2>${esc(t('why.title'))}</h2>
            <div class="gold-rule"></div>
          </div>
          <div class="features">
            ${t('why.f').map(([h, p], i) => `<div class="feature"><div class="ic">${I[['star', 'phone', 'cash', 'truck'][i]]}</div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}
          </div>
        </div>
      </section>

      <section class="block" id="contact">
        <div class="container contact">
          <div class="contact-card">
            <span class="eyebrow">${esc(t('contact.eyebrow'))}</span>
            <h2>${esc(t('contact.title'))}</h2>
            <p>${esc(t('contact.text'))}</p>
            <ul class="contact-list">
              <li><span class="ic">${I.chat}</span><span>WhatsApp<br><a href="${waLink(store.whatsapp, t('contact.waMsg'))}" target="_blank" rel="noopener">${ltr(fmtPhone(store.whatsapp))}</a></span></li>
            </ul>
          </div>
          <div class="contact-side">
            <span class="eyebrow">${esc(t('contact.ready'))}</span>
            <h2 dir="ltr" style="text-align:start">WE MAKE IT SIMPLE.</h2>
            <p style="color:var(--muted)">${esc(t('contact.readyText'))}</p>
            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:12px">
              <a href="/commande" class="btn btn-primary" data-link>${esc(t('nav.order'))}</a>
              <a href="${waLink(store.whatsapp, t('contact.waMsg'))}" class="btn btn-whatsapp" target="_blank" rel="noopener">${icon('chat', 18)} ${esc(t('contact.wa'))}</a>
            </div>
          </div>
        </div>
      </section>`;
  }

  function renderProduct(slug) {
    const p = store.products.find(x => x.slug === slug);
    if (!p) return renderNotFound();
    document.title = `${tr(p.name)} — WEBYA NFC`;
    const images = p.images.length ? p.images : ['/images/logo.svg'];
    let cur = 0;
    const startQty = Math.max(1, getQty()[p.id] || 1);

    app.innerHTML = `
      <div class="container">
        <div class="crumbs-light"><a href="/#produits" data-link>${esc(t('product.back'))}</a></div>
        <div class="pdp">
          <div>
            <div class="gallery-main">
              <img id="mainImg" src="${esc(images[0])}" alt="${esc(tr(p.name))}">
              ${images.length > 1 ? `<button class="gallery-nav prev" aria-label="‹">${I.left}</button><button class="gallery-nav next" aria-label="›">${I.right}</button>` : ''}
            </div>
            ${images.length > 1 ? `<div class="thumbs">${images.map((src, i) => `<button data-i="${i}" class="${i === 0 ? 'active' : ''}" aria-label="${i + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
          </div>
          <div class="pdp-info">
            <span class="eyebrow" dir="ltr">WEBYA NFC</span>
            <h1>${esc(tr(p.name))}</h1>
            <div class="pdp-price">${money(p.price)}</div>
            <p class="pdp-desc">${esc(tr(p.description))}</p>
            <div class="opt"><div class="opt-label">${esc(t('products.color'))} : <span>${esc(tr(p.color))}</span></div>
              <div class="color-opts"><span class="color-opt active" style="background:${esc(p.colorHex)}" title="${esc(tr(p.color))}"></span></div></div>
            <div class="opt"><div class="opt-label">${esc(t('product.qty'))}</div>
              <div class="buy-row">
                <div class="qty"><button type="button" data-q="-1" aria-label="-">−</button><input id="qtyIn" type="number" min="1" max="${MAX_QTY}" value="${startQty}" aria-label="${esc(t('product.qty'))}"><button type="button" data-q="1" aria-label="+">+</button></div>
                <button class="btn btn-gold" id="orderBtn">${esc(t('product.order'))}</button>
              </div>
            </div>
            <div class="delivery-box"><b>${esc(t('product.deliveryLabel'))} : ${deliveryLine()}</b>${deliveryNote()}</div>
            <div class="perks">${t('product.perks').map((txt, i) => `<div>${I[['truck', 'cash', 'chat', 'shield'][i]]} ${esc(txt)}</div>`).join('')}</div>
          </div>
        </div>
      </div>`;

    const setImg = (i) => {
      cur = (i + images.length) % images.length;
      $('#mainImg').src = images[cur];
      $$('.thumbs button').forEach((b, j) => b.classList.toggle('active', j === cur));
    };
    $$('.thumbs button').forEach(b => b.addEventListener('click', () => setImg(+b.dataset.i)));
    $('.gallery-nav.prev')?.addEventListener('click', () => setImg(cur - 1));
    $('.gallery-nav.next')?.addEventListener('click', () => setImg(cur + 1));
    const qtyIn = $('#qtyIn');
    const clamp = (v) => Math.max(1, Math.min(MAX_QTY, Math.floor(Number(v) || 1)));
    $$('[data-q]').forEach(b => b.addEventListener('click', () => { qtyIn.value = clamp(+qtyIn.value + +b.dataset.q); }));
    qtyIn.addEventListener('change', () => { qtyIn.value = clamp(qtyIn.value); });
    $('#orderBtn').addEventListener('click', () => {
      const q = getQty(); q[p.id] = clamp(qtyIn.value); setQty(q);
      navigate('/commande');
    });
  }

  function renderOrder() {
    document.title = `${t('order.title')} — WEBYA NFC`;
    const qty = getQty();
    const f = getForm();
    const cities = ['Casablanca', 'Rabat', 'Marrakech', 'Fès', 'Tanger', 'Agadir', 'Meknès', 'Oujda', 'Kénitra', 'Tétouan', 'Salé', 'Témara', 'Mohammedia', 'El Jadida', 'Béni Mellal', 'Nador', 'Safi', 'Khouribga', 'Laâyoune', 'Dakhla'];

    app.innerHTML = `
      <div class="page-head"><div class="container"><h1>${esc(t('order.title'))}</h1></div></div>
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

  $('#menuToggle').addEventListener('click', (e) => {
    const open = $('#navLinks').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', open);
  });

  applyLang();
  fetch('/api/store', { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error(); return r.json(); })
    .then(data => { store = data; renderChrome(); render(); })
    .catch(() => { app.innerHTML = '<div class="loading">Erreur de chargement — رجاءً عاود حمّل الصفحة.</div>'; });
})();
