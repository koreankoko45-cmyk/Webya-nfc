/* WEBYA NFC — administration */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mad = (n) => `${Number(n).toLocaleString('fr-MA', { maximumFractionDigits: 2 })} MAD`;
  const date = (d) => new Date(d).toLocaleString('fr-MA', { dateStyle: 'medium', timeStyle: 'short' });
  let main = null; // created only after login
  const DASH_HTML = `<aside class="side">
      <a href="/" class="logo" target="_blank" rel="noopener"><img src="/images/logo.svg" alt="" width="36" height="36"><span>WEBYA NFC<small>ADMIN</small></span></a>
      <nav class="side-nav" id="sideNav">
        <button data-tab="orders" class="active">Commandes <span class="pill" id="newOrdersPill" hidden></span></button>
        <button data-tab="products">Produits (prix &amp; photos)</button>
        <button data-tab="whatsapp">Numéro WhatsApp</button>
        <button data-tab="security">Sécurité</button>
      </nav>
      <div class="side-foot">
        <span class="muted small" id="whoami"></span>
        <button class="btn btn-outline btn-sm btn-block" id="logoutBtn">Déconnexion</button>
      </div>
    </aside>
    <main class="main" id="main"></main>`;

  let D = null;
  let tab = 'orders';

  async function api(path, opts = {}) {
    const isForm = opts.body instanceof FormData;
    const res = await fetch(`/api/admin${path}`, {
      method: opts.method || 'GET',
      headers: opts.body && !isForm ? { 'Content-Type': 'application/json' } : {},
      body: isForm ? opts.body : opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== '/login') { showLogin(); throw new Error('Session expirée — reconnectez-vous.'); }
    if (!res.ok) throw new Error(data.error || 'Erreur');
    return data;
  }

  let toastTimer;
  function toast(msg, bad = false) {
    const t = $('#toast'); t.textContent = msg; t.style.background = bad ? '#b91c1c' : '';
    t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
  }

  /* ---------------- Connexion ---------------- */
  // Logged out: destroy the dashboard and every piece of loaded data.
  function showLogin() {
    closeModal();
    const dash = $('#dashView'); if (dash) dash.remove();
    main = null; D = null; tab = 'orders';
    $('#lp').value = ''; $('#lp').type = 'password'; $('#showPw').checked = false;
    $('#loginView').hidden = false;
  }
  // Logged in (server-confirmed): build the dashboard.
  function mountDash() {
    if ($('#dashView')) return;
    const dash = document.createElement('div');
    dash.id = 'dashView'; dash.className = 'dash'; dash.innerHTML = DASH_HTML;
    $('#loginView').after(dash);
    main = $('#main');
    $('#sideNav').addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) go(b.dataset.tab); });
    $('#logoutBtn').addEventListener('click', async () => { await api('/logout', { method: 'POST' }).catch(() => {}); showLogin(); });
  }
  async function showDash(username) {
    await refresh(); // throws (and returns to the login form) if the server refuses
    $('#loginView').hidden = true; mountDash();
    $('#whoami').textContent = `Connecté : ${username}`;
    updatePill(); go(tab);
  }
  // Stop the browser from pre-filling an old saved password: the fields stay read-only
  // (browsers skip read-only fields) until the person focuses them, and start empty.
  ['#lu', '#lp'].forEach(sel => {
    const el = $(sel); el.value = '';
    const unlock = () => el.removeAttribute('readonly');
    el.addEventListener('focus', unlock); el.addEventListener('pointerdown', unlock);
  });
  $('#showPw').addEventListener('change', (e) => { $('#lp').type = e.target.checked ? 'text' : 'password'; });

  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#loginErr'); err.classList.remove('show');
    try {
      const out = await api('/login', { method: 'POST', body: { username: $('#lu').value, password: $('#lp').value } });
      e.target.reset();
      await showDash(out.username);
    } catch (ex) { showLogin(); err.textContent = ex.message; err.classList.add('show'); }
  });

  async function refresh() {
    D = await api('/data');
    updatePill();
  }
  function updatePill() {
    const pill = $('#newOrdersPill'); if (!pill || !D) return;
    const n = D.orders.filter(o => o.status === 'new').length;
    pill.textContent = n; pill.hidden = !n;
  }

  function go(name) {
    if (!main || !D) return showLogin();
    tab = name;
    $$('#sideNav button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    ({ orders, products, whatsapp, security }[name])();
    window.scrollTo(0, 0);
  }

  function openModal(title, html) { $('#modalTitle').textContent = title; $('#modalBody').innerHTML = html; $('#modal').hidden = false; document.body.style.overflow = 'hidden'; }
  function closeModal() { $('#modal').hidden = true; document.body.style.overflow = ''; }
  $('#modal').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

  /* ---------------- Commandes ---------------- */
  const STATUS = { new: 'Nouvelle', confirmed: 'Confirmée', shipped: 'Expédiée', delivered: 'Livrée', cancelled: 'Annulée' };
  function orders() {
    let filter = 'all', q = '';
    const delivered = D.orders.filter(o => o.status === 'delivered');
    main.innerHTML = `
      <div class="top"><h1>Commandes</h1><a class="btn btn-gold" href="/" target="_blank" rel="noopener">Voir la boutique ↗</a></div>
      <div class="stats">
        <div class="stat gold"><b>${D.orders.filter(o => o.status === 'new').length}</b><span>Nouvelles commandes</span></div>
        <div class="stat"><b>${D.orders.filter(o => o.status !== 'cancelled').length}</b><span>Commandes (hors annulées)</span></div>
        <div class="stat"><b>${mad(delivered.reduce((s, o) => s + o.total, 0))}</b><span>Chiffre livré</span></div>
        <div class="stat"><b>${esc(D.settings.activeWhatsapp)}</b><span>WhatsApp qui reçoit les commandes</span></div>
      </div>
      <div class="filters-row">
        <select class="input" id="of"><option value="all">Tous les statuts</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <input class="input" id="oq" type="search" placeholder="Rechercher : nom, téléphone, ville, n°">
      </div>
      <div class="panel" id="olist"></div>
      <p class="muted small">Chaque commande envoyée depuis le site est enregistrée ici, même si le client n'a pas encore appuyé sur « Envoyer » dans WhatsApp.</p>`;
    const draw = () => {
      const list = D.orders.filter(o => (filter === 'all' || o.status === filter) &&
        (!q || [o.number, o.customer.name, o.customer.phone, o.customer.city].join(' ').toLowerCase().includes(q)));
      $('#olist').innerHTML = list.length ? `<div class="table-wrap"><table class="tbl">
        <thead><tr><th>Commande</th><th>Client</th><th>Produits</th><th>Total</th><th>Statut</th><th></th></tr></thead>
        <tbody>${list.map(o => `<tr>
          <td><b>${esc(o.number)}</b><br><span class="muted small">${date(o.createdAt)}</span></td>
          <td>${esc(o.customer.name)}<br><span class="muted small">${esc(o.customer.phone)} · ${esc(o.customer.city)}</span></td>
          <td><ul class="order-items">${o.items.map(i => `<li>${i.qty} × ${esc(i.name.fr)} (${esc(i.color.fr)})</li>`).join('')}</ul></td>
          <td><b>${mad(o.total)}</b><br><span class="muted small">+ livraison</span></td>
          <td><select class="input" data-status="${o.id}" style="padding:.45em .7em;width:auto">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === o.status ? ' selected' : ''}>${v}</option>`).join('')}</select></td>
          <td class="actions"><button class="btn btn-outline btn-sm" data-view="${o.id}">Détails</button></td>
        </tr>`).join('')}</tbody></table></div>` : '<p class="muted">Aucune commande pour le moment.</p>';
      $$('[data-status]').forEach(sel => sel.addEventListener('change', async () => {
        try { await api(`/orders/${sel.dataset.status}`, { method: 'PUT', body: { status: sel.value } }); await refresh(); toast('Statut mis à jour'); }
        catch (e) { toast(e.message, true); }
      }));
      $$('[data-view]').forEach(b => b.addEventListener('click', () => viewOrder(D.orders.find(o => o.id === b.dataset.view))));
    };
    $('#of').addEventListener('change', e => { filter = e.target.value; draw(); });
    $('#oq').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); draw(); });
    draw();
  }
  function viewOrder(o) {
    const c = o.customer;
    const waNum = c.phone.replace(/\D/g, '').replace(/^0/, '212');
    openModal(`Commande ${o.number}`, `
      <p><span class="status ${o.status}">${STATUS[o.status]}</span> <span class="muted small">· ${date(o.createdAt)} · langue : ${o.lang === 'ar' ? 'العربية' : 'Français'} · envoyée au ${esc(o.sentTo)}</span></p>
      <div class="grid-2">
        <div class="panel"><h2>Client</h2><p style="margin:0">${esc(c.name)}<br>${esc(c.phone)}<br>${esc(c.address)}<br><b>${esc(c.city)}</b></p></div>
        <div class="panel"><h2>Montant</h2><p style="margin:0">Sous-total : ${mad(o.subtotal)}<br>Livraison : 0 DH (selon la ville)<br><b>Total : ${mad(o.total)}</b><br><span class="muted small">Paiement à la livraison</span></p></div>
      </div>
      <table class="tbl"><thead><tr><th>Produit</th><th>Couleur</th><th>Qté</th><th>Prix</th><th>Total</th></tr></thead><tbody>
        ${o.items.map(i => `<tr><td>${esc(i.name.fr)}</td><td>${esc(i.color.fr)}</td><td>${i.qty}</td><td>${mad(i.unitPrice)}</td><td>${mad(i.lineTotal)}</td></tr>`).join('')}
      </tbody></table>
      <div class="modal-foot">
        <button class="btn btn-danger btn-sm" id="delOrder">Supprimer</button>
        <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="https://wa.me/${esc(waNum)}?text=${encodeURIComponent(o.lang === 'ar' ? `السلام ${c.name}، معاك WEBYA NFC بخصوص الطلب ديالك ${o.number}.` : `Bonjour ${c.name}, ici WEBYA NFC au sujet de votre commande ${o.number}.`)}">Écrire au client</a>
      </div>`);
    $('#delOrder').addEventListener('click', async () => {
      if (!confirm(`Supprimer la commande ${o.number} ? Action irréversible.`)) return;
      try { await api(`/orders/${o.id}`, { method: 'DELETE' }); closeModal(); await refresh(); go('orders'); toast('Commande supprimée'); } catch (e) { toast(e.message, true); }
    });
  }

  /* ---------------- Produits : prix & photos ---------------- */
  function products() {
    main.innerHTML = `
      <div class="top"><h1>Produits — prix &amp; photos</h1></div>
      ${D.products.map(p => `
        <div class="panel">
          <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">
            <img src="${esc(p.images[0] || '/images/logo.svg')}" alt="" style="width:90px;height:90px;border-radius:14px;object-fit:cover;background:var(--violet-50)">
            <div style="flex:1;min-width:200px">
              <h2 style="margin:0">${esc(p.name.fr)} <span class="muted" style="font-family:Cairo,sans-serif;font-weight:600">· ${esc(p.name.ar)}</span></h2>
              <p class="muted" style="margin:.2em 0">Couleur : ${esc(p.color.fr)} · ${p.images.length} photo(s)</p>
              <p style="margin:0;font-size:1.3rem;font-weight:700;color:var(--purple-800)">${mad(p.price)}</p>
            </div>
            <button class="btn btn-primary" data-edit="${esc(p.id)}">Modifier le prix / les photos</button>
          </div>
        </div>`).join('')}`;
    $$('[data-edit]').forEach(b => b.addEventListener('click', () => productForm(D.products.find(p => p.id === b.dataset.edit))));
  }

  function productForm(p) {
    const images = [...p.images];
    openModal(`${p.name.fr}`, `
      <form id="pForm" novalidate>
        <div class="form-error" id="pErr"></div>
        <div class="field"><label for="pPrice">Prix (MAD)</label><input class="input" id="pPrice" type="number" min="1" step="1" value="${esc(p.price)}" style="max-width:220px"></div>
        <div class="field"><label>Photos</label><div class="hint" style="margin-bottom:8px">La 1ʳᵉ photo est la photo principale. Utilisez ◀ ▶ pour changer l'ordre, ✕ pour supprimer.</div>
          <div class="img-grid" id="imgGrid"></div>
          <label class="upload-zone" for="imgUp" id="upZone">+ Ajouter des photos (JPG, PNG, WEBP · max 5 Mo)</label>
          <input id="imgUp" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden>
        </div>
        <div class="modal-foot"><button type="button" class="btn btn-outline" data-close>Annuler</button><button class="btn btn-primary" type="submit">Enregistrer</button></div>
      </form>`);
    const draw = () => {
      $('#imgGrid').innerHTML = images.map((src, i) => `<div class="img-item"><img src="${esc(src)}" alt="">${i === 0 ? '<span class="tag gold first">Principale</span>' : ''}
        <div class="ctl"><button type="button" data-mv="${i}" data-d="-1" aria-label="Avant">◀</button><button type="button" data-rm="${i}" aria-label="Supprimer">✕</button><button type="button" data-mv="${i}" data-d="1" aria-label="Après">▶</button></div></div>`).join('');
      $$('[data-rm]', $('#imgGrid')).forEach(b => b.addEventListener('click', () => { images.splice(+b.dataset.rm, 1); draw(); }));
      $$('[data-mv]', $('#imgGrid')).forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.mv, j = i + +b.dataset.d; if (j < 0 || j >= images.length) return;
        [images[i], images[j]] = [images[j], images[i]]; draw();
      }));
    };
    draw();
    $('#imgUp').addEventListener('change', async (e) => {
      const files = [...e.target.files]; if (!files.length) return;
      const fd = new FormData(); files.forEach(f => fd.append('images', f));
      const zone = $('#upZone'); zone.textContent = 'Envoi en cours…';
      try { const out = await api('/upload', { method: 'POST', body: fd }); images.push(...out.urls); draw(); toast(`${out.urls.length} photo(s) ajoutée(s) — pensez à enregistrer`); }
      catch (ex) { toast(ex.message, true); }
      zone.textContent = '+ Ajouter des photos (JPG, PNG, WEBP · max 5 Mo)'; e.target.value = '';
    });
    $('#pForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(`/products/${p.id}`, { method: 'PUT', body: { price: $('#pPrice').value, images } });
        closeModal(); await refresh(); products(); toast('Produit enregistré');
      } catch (ex) { const el = $('#pErr'); el.textContent = ex.message; el.classList.add('show'); }
    });
  }

  /* ---------------- WhatsApp ---------------- */
  function whatsapp() {
    const s = D.settings;
    main.innerHTML = `
      <div class="top"><h1>Numéro WhatsApp</h1></div>
      <div class="panel" style="max-width:620px">
        <h2>Quel numéro reçoit les commandes ?</h2>
        <p class="muted small">Le message de commande du client est envoyé à ce numéro. Il est aussi utilisé pour les boutons WhatsApp du site.</p>
        <form id="waForm">
          ${s.whatsappNumbers.map(n => `<label class="radio-card"><input type="radio" name="wa" value="${esc(n)}"${n === s.activeWhatsapp ? ' checked' : ''}> WhatsApp ${esc(n)}${n === s.activeWhatsapp ? '<span class="tag gold" style="margin-inline-start:auto">Actif</span>' : ''}</label>`).join('')}
          <button class="btn btn-gold" type="submit" style="margin-top:8px">Enregistrer</button>
        </form>
      </div>`;
    $('#waForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = (e.target.querySelector('input[name=wa]:checked') || {}).value;
      try { D.settings = await api('/whatsapp', { method: 'PUT', body: { activeWhatsapp: v } }); toast(`Les commandes arrivent maintenant sur ${v}`); whatsapp(); }
      catch (ex) { toast(ex.message, true); }
    });
  }

  /* ---------------- Sécurité ---------------- */
  function security() {
    main.innerHTML = `
      <div class="top"><h1>Sécurité</h1></div>
      <div class="panel" style="max-width:520px">
        <h2>Changer le mot de passe</h2>
        <form id="pwForm"><div class="form-error" id="pwErr"></div>
          <div class="field"><label for="pc">Mot de passe actuel</label><input class="input" id="pc" type="password" autocomplete="current-password" required></div>
          <div class="field"><label for="pn">Nouveau mot de passe</label><input class="input" id="pn" type="password" autocomplete="new-password" minlength="10" required><div class="hint">Au moins 10 caractères.</div></div>
          <div class="field"><label for="pk">Confirmer</label><input class="input" id="pk" type="password" autocomplete="new-password" required></div>
          <button class="btn btn-primary" type="submit">Mettre à jour</button>
        </form>
      </div>`;
    $('#pwForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const err = $('#pwErr'); err.classList.remove('show');
      if ($('#pn').value !== $('#pk').value) { err.textContent = 'Les mots de passe ne correspondent pas.'; err.classList.add('show'); return; }
      try { await api('/password', { method: 'PUT', body: { current: $('#pc').value, next: $('#pn').value } }); e.target.reset(); toast('Mot de passe mis à jour'); }
      catch (ex) { err.textContent = ex.message; err.classList.add('show'); }
    });
  }

  fetch('/api/admin/me', { credentials: 'same-origin' })
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(me => showDash(me.username))
    .catch(() => showLogin());
})();
