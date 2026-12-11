'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
// Vercel (and similar serverless hosts) only allow writing to /tmp, and /tmp is
// wiped whenever an instance is recycled. Locally / on a VPS we keep using ./data.
// Detect Vercel / serverless even when Vercel's system variables are not exposed at runtime.
const ON_VERCEL = !!(process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_URL ||
  process.env.AWS_LAMBDA_FUNCTION_NAME || __dirname.startsWith('/var/task'));
const DATA_DIR = process.env.DATA_DIR || (ON_VERCEL ? path.join(os.tmpdir(), 'webya-nfc', 'data') : path.join(ROOT, 'data'));
const UPLOAD_DIR = process.env.UPLOAD_DIR || (ON_VERCEL ? path.join(os.tmpdir(), 'webya-nfc', 'uploads') : path.join(ROOT, 'uploads'));
const DB_FILE = path.join(DATA_DIR, 'db.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
const SECRET_FILE = path.join(DATA_DIR, '.session-secret');
const SEED_FILE = path.join(ROOT, 'data', 'seed.json');
const IS_PROD = process.env.NODE_ENV === 'production' || ON_VERCEL;
const DELIVERY_NOTE = 'Delivery depends on the city / Livraison selon la ville / التوصيل حسب المدينة';

/* ---------------- Storage ----------------
   JSON file when the disk is writable; otherwise the store keeps running
   from memory so the site never fails to load. */
let canWrite = true;
function tryMkdir(dir) {
  try { fs.mkdirSync(dir, { recursive: true }); return true; }
  catch (err) { console.warn(`[storage] cannot create ${dir}: ${err.code || err.message}`); return false; }
}
function tryWrite(file, content, mode) {
  if (!canWrite) return false;
  try { fs.writeFileSync(file, content, mode ? { mode } : undefined); return true; }
  catch (err) { canWrite = false; console.warn(`[storage] ${file} not writable (${err.code || err.message}) — using in-memory storage.`); return false; }
}
function tryRead(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch { return null; }
}
canWrite = tryMkdir(DATA_DIR);
tryMkdir(UPLOAD_DIR);

function loadDb() {
  const existing = tryRead(DB_FILE);
  if (existing) {
    try { return JSON.parse(existing); } catch { console.warn('[storage] db.json is corrupt — starting from seed.'); }
  }
  const seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
  seed.orders = [];
  seed.orderCounter = 1000;
  tryWrite(DB_FILE, JSON.stringify(seed, null, 2));
  return seed;
}
let db = loadDb();
let writeChain = Promise.resolve();
function save() {
  if (!canWrite) return writeChain;
  const snapshot = JSON.stringify(db, null, 2);
  writeChain = writeChain.then(async () => {
    const tmp = DB_FILE + '.tmp';
    await fs.promises.writeFile(tmp, snapshot);
    await fs.promises.rename(tmp, DB_FILE);
  }).catch(err => { canWrite = false; console.warn('[storage] write failed — continuing in memory:', err.code || err.message); });
  return writeChain;
}

/* ---------------- Admin account ---------------- */
// Priority: saved admin.json (local/VPS) > ADMIN_PASSWORD env var > random password printed once (local only).
let adminAccount = null;
(() => {
  const saved = tryRead(ADMIN_FILE);
  if (saved) { try { adminAccount = JSON.parse(saved); return; } catch {} }
  const username = process.env.ADMIN_USER || 'Admin ikram';
  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    if (ON_VERCEL) {
      console.warn('[admin] ADMIN_PASSWORD is not set — admin login is disabled. Add it in Vercel > Settings > Environment Variables.');
      return;
    }
    password = crypto.randomBytes(9).toString('base64url');
    console.log('\n================================================================');
    console.log(' WEBYA NFC — compte admin créé');
    console.log(`   utilisateur : ${username}`);
    console.log(`   mot de passe: ${password}`);
    console.log(' Changez-le après la première connexion (Admin > Sécurité).');
    console.log('================================================================\n');
  }
  adminAccount = { username, hash: bcrypt.hashSync(password, 12) };
  // Each server instance hashes with its own random salt, so the login cookie gets a tag
  // that every instance computes identically from the same username + password.
  adminAccount.tag = crypto.createHash('sha256').update(`webya-nfc-pw|${username}|${password}`).digest('hex').slice(0, 16);
  if (!ON_VERCEL) tryWrite(ADMIN_FILE, JSON.stringify(adminAccount), 0o600);
})();
const readAdmin = () => adminAccount;

// Secret used to sign the admin login cookie. It must be identical on every
// server instance, so it comes from SESSION_SECRET, or is derived from ADMIN_PASSWORD.
let sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret && process.env.ADMIN_PASSWORD) {
  sessionSecret = crypto.createHash('sha256').update(`webya-nfc-session|${process.env.ADMIN_PASSWORD}`).digest('hex');
}
if (!sessionSecret) {
  sessionSecret = (tryRead(SECRET_FILE) || '').trim();
  if (!sessionSecret) {
    sessionSecret = crypto.randomBytes(48).toString('hex');
    tryWrite(SECRET_FILE, sessionSecret, 0o600);
  }
}

/* ---------------- Admin login cookie (stateless, signed) ---------------- */
const COOKIE = 'webya_admin';
const SESSION_MS = 1000 * 60 * 60 * 8;
const b64 = (s) => Buffer.from(s).toString('base64url');
const sign = (data) => crypto.createHmac('sha256', sessionSecret).update(data).digest('base64url');
// Tied to the current password hash, so changing the password logs out every device.
const pwTag = () => (!adminAccount ? '' : adminAccount.tag || crypto.createHash('sha256').update(adminAccount.hash).digest('hex').slice(0, 16));
function makeToken(username) {
  const data = b64(JSON.stringify({ u: username, exp: Date.now() + SESSION_MS, v: pwTag() }));
  return `${data}.${sign(data)}`;
}
function readToken(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(`${COOKIE}=`));
  if (!raw || !adminAccount) return null;
  const [data, sig] = decodeURIComponent(raw.slice(COOKIE.length + 1)).split('.');
  if (!data || !sig) return null;
  const expected = sign(data);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const p = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (p.exp < Date.now() || p.v !== pwTag() || p.u !== adminAccount.username) return null;
    return { username: p.u };
  } catch { return null; }
}
function setAuthCookie(res, token, maxAgeMs) {
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(maxAgeMs / 1000)}${IS_PROD ? '; Secure' : ''}`);
}

/* ---------------- Helpers ---------------- */
const uid = (prefix) => `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
const str = (v, max = 500) => String(v ?? '').trim().slice(0, max);
const num = (v, def = 0) => { const n = Number(v); return Number.isFinite(n) ? n : def; };
const toIntlMA = (local) => {
  const d = String(local).replace(/\D/g, '');
  if (d.startsWith('212')) return d;
  if (d.startsWith('0')) return '212' + d.slice(1);
  return d;
};
const isLocalPath = (u) => typeof u === 'string' && /^\/(images|uploads)\/[\w\-./]+$/.test(u) && !u.includes('..');

function rateLimit(map, key, limit, windowMs) {
  const now = Date.now();
  const hits = (map.get(key) || []).filter(t => now - t < windowMs);
  hits.push(now);
  map.set(key, hits);
  return hits.length > limit;
}

// WhatsApp message labels, in the language the customer used on the site.
const MSG = {
  fr: {
    title: '*NOUVELLE COMMANDE — WEBYA NFC*', order: 'Commande', customer: '*Client*', name: 'Nom', phone: 'Téléphone',
    city: 'Ville', address: 'Adresse', products: '*Produits*', color: 'Couleur', qty: 'Quantité',
    subtotal: 'Sous-total', delivery: 'Livraison', total: '*TOTAL*', payment: 'Paiement : à la livraison (Cash on Delivery)', cur: 'MAD', dh: 'DH',
  },
  ar: {
    title: '*طلب جديد — WEBYA NFC*', order: 'رقم الطلب', customer: '*الزبون*', name: 'السمية', phone: 'التيليفون',
    city: 'المدينة', address: 'العنوان', products: '*المنتوجات*', color: 'اللون', qty: 'الكمية',
    subtotal: 'المجموع', delivery: 'التوصيل', total: '*المجموع الكلي*', payment: 'الخلاص: عند الاستلام (Cash on Delivery)', cur: 'درهم', dh: 'درهم',
  },
};

/* ---------------- App ---------------- */
const app = express();
app.disable('x-powered-by');
if (IS_PROD) app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  next();
});
app.use(express.json({ limit: '100kb' }));
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', fallthrough: false }));
app.use(express.static(path.join(ROOT, 'public'), { extensions: ['html'] }));

/* ---------------- Public API ---------------- */
app.get('/api/store', (req, res) => {
  res.json({
    whatsapp: db.settings.activeWhatsapp,
    deliveryNote: DELIVERY_NOTE,
    products: db.products.map(({ id, slug, name, color, colorHex, description, price, images }) => ({ id, slug, name, color, colorHex, description, price, images })),
  });
});

const orderHits = new Map();
app.post('/api/orders', (req, res) => {
  const b = req.body || {};
  const lang = b.lang === 'ar' ? 'ar' : 'fr';
  const E = lang === 'ar'
    ? { tooMany: 'بزاف ديال الطلبات، عاود من بعد شوية.', fields: 'عافاك عمّر السمية، المدينة والعنوان.', phone: 'دخّل نمرة تيليفون مغربية صحيحة (مثلا 06 12 34 56 78).', empty: 'اختار منتوج واحد على الأقل.' }
    : { tooMany: 'Trop de commandes, réessayez plus tard.', fields: 'Veuillez remplir votre nom, ville et adresse.', phone: 'Entrez un numéro marocain valide (ex : 06 12 34 56 78).', empty: 'Choisissez au moins un produit.' };
  if (rateLimit(orderHits, req.ip, 10, 10 * 60 * 1000)) return res.status(429).json({ error: E.tooMany });

  const customer = { name: str(b.name, 100), phone: str(b.phone, 30), city: str(b.city, 80), address: str(b.address, 400) };
  if (!customer.name || !customer.city || !customer.address) return res.status(400).json({ error: E.fields });
  if (!/^(\+?212|0)[5-7]\d{8}$/.test(customer.phone.replace(/[\s.-]/g, ''))) return res.status(400).json({ error: E.phone });

  // Prices always come from the server, never from the browser.
  const lines = [];
  for (const it of (Array.isArray(b.items) ? b.items : []).slice(0, 10)) {
    const p = db.products.find(x => x.id === it.productId);
    const qty = Math.floor(num(it.qty));
    if (!p || qty < 1) continue;
    if (lines.some(l => l.productId === p.id)) continue;
    const q = Math.min(qty, 50);
    lines.push({ productId: p.id, name: p.name, color: p.color, qty: q, unitPrice: p.price, lineTotal: p.price * q });
  }
  if (!lines.length) return res.status(400).json({ error: E.empty });

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const deliveryFee = 0;
  const total = subtotal + deliveryFee;
  db.orderCounter = (db.orderCounter || 1000) + 1;
  const order = {
    id: uid('o'), number: `WB-${db.orderCounter}`, createdAt: new Date().toISOString(), lang,
    status: 'new', customer, items: lines, subtotal, deliveryFee, total, sentTo: db.settings.activeWhatsapp,
  };

  const L = MSG[lang];
  const money = (n) => `${n} ${L.cur}`;
  const msg = [
    L.title,
    `${L.order}: ${order.number}`,
    '',
    L.customer,
    `${L.name}: ${customer.name}`,
    `${L.phone}: ${customer.phone}`,
    `${L.city}: ${customer.city}`,
    `${L.address}: ${customer.address}`,
    '',
    L.products,
    ...lines.map((l, i) => `${i + 1}. ${l.name[lang]}\n   ${L.color}: ${l.color[lang]}\n   ${L.qty}: ${l.qty} × ${money(l.unitPrice)} = ${money(l.lineTotal)}`),
    '',
    `${L.subtotal}: ${money(subtotal)}`,
    `${L.delivery}: 0 ${L.dh} (${DELIVERY_NOTE})`,
    `${L.total}: ${money(total)}`,
    '',
    L.payment,
  ].join('\n');

  db.orders.unshift(order);
  save();
  res.json({
    orderNumber: order.number, subtotal, deliveryFee, total, message: msg,
    whatsappUrl: `https://wa.me/${toIntlMA(db.settings.activeWhatsapp)}?text=${encodeURIComponent(msg)}`,
  });
});

/* ---------------- Admin ---------------- */
// CSRF defence: SameSite=Strict cookie + same-origin check on every change.
app.use('/api/admin', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin') || req.get('referer');
  try { if (origin && new URL(origin).host === req.get('host')) return next(); } catch {}
  res.status(403).json({ error: 'Forbidden' });
});

const loginHits = new Map();
const LOGIN_MAX_FAILS = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
app.post('/api/admin/login', async (req, res) => {
  // Only failed attempts count, and attempts made while blocked do not extend the block.
  const now = Date.now();
  const fails = (loginHits.get(req.ip) || []).filter(t => now - t < LOGIN_WINDOW_MS);
  loginHits.set(req.ip, fails);
  if (fails.length >= LOGIN_MAX_FAILS) {
    const mins = Math.max(1, Math.ceil((fails[0] + LOGIN_WINDOW_MS - now) / 60000));
    return res.status(429).json({ error: `Trop de tentatives. Réessayez dans ${mins} minute${mins > 1 ? 's' : ''}.` });
  }
  const { username, password } = req.body || {};
  const admin = readAdmin();
  if (!admin) return res.status(503).json({ error: "Connexion admin désactivée : ajoutez la variable ADMIN_PASSWORD dans les réglages de l'hébergeur (Vercel > Settings > Environment Variables), puis redéployez." });
  const ok = typeof username === 'string' && typeof password === 'string' &&
    username === admin.username && await bcrypt.compare(password, admin.hash);
  if (!ok) {
    fails.push(now);
    const left = LOGIN_MAX_FAILS - fails.length;
    return res.status(401).json({ error: `Nom d'utilisateur ou mot de passe incorrect.${left > 0 && left <= 3 ? ` Encore ${left} essai${left > 1 ? 's' : ''} avant un blocage de 15 minutes.` : ''}` });
  }
  loginHits.delete(req.ip);
  setAuthCookie(res, makeToken(admin.username), SESSION_MS);
  res.json({ ok: true, username: admin.username });
});
app.post('/api/admin/logout', (req, res) => { setAuthCookie(res, '', 0); res.json({ ok: true }); });

app.use('/api/admin', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
// Every /api/admin route except login/logout requires a valid login, including any route added later.
app.use('/api/admin', (req, res, next) => (req.path === '/login' || req.path === '/logout') ? next() : requireAdmin(req, res, next));

function requireAdmin(req, res, next) {
  const user = readToken(req);
  if (user) { req.admin = user; return next(); }
  res.status(401).json({ error: 'Non connecté' });
}
app.get('/api/admin/me', requireAdmin, (req, res) => res.json({ username: req.admin.username }));

app.get('/api/admin/data', requireAdmin, (req, res) => res.json({ settings: db.settings, products: db.products, orders: db.orders }));

// Products: change price and photos
app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const p = db.products.find(x => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Produit introuvable' });
  const price = Math.round(num(req.body && req.body.price) * 100) / 100;
  if (!(price > 0)) return res.status(400).json({ error: 'Le prix doit être supérieur à 0.' });
  const images = (Array.isArray(req.body.images) ? req.body.images : []).filter(isLocalPath).slice(0, 10);
  if (!images.length) return res.status(400).json({ error: 'Ajoutez au moins une photo.' });
  p.price = price;
  p.images = images;
  save(); res.json(p);
});

// WhatsApp number that receives orders
app.put('/api/admin/whatsapp', requireAdmin, (req, res) => {
  const active = String((req.body && req.body.activeWhatsapp) || '');
  if (!db.settings.whatsappNumbers.includes(active)) return res.status(400).json({ error: 'Numéro invalide.' });
  db.settings.activeWhatsapp = active;
  save(); res.json(db.settings);
});

// Orders
const STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];
app.put('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const o = db.orders.find(x => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'Commande introuvable' });
  const status = str(req.body && req.body.status, 20);
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Statut invalide' });
  o.status = status; save(); res.json(o);
});
app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
  db.orders = db.orders.filter(o => o.id !== req.params.id); save(); res.json({ ok: true });
});

// Password
app.put('/api/admin/password', requireAdmin, async (req, res) => {
  const { current, next: nextPw } = req.body || {};
  const admin = readAdmin();
  if (!(typeof current === 'string' && await bcrypt.compare(current, admin.hash))) return res.status(400).json({ error: 'Mot de passe actuel incorrect.' });
  if (typeof nextPw !== 'string' || nextPw.length < 10) return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 10 caractères.' });
  if (ON_VERCEL) return res.status(400).json({ error: "Sur Vercel, le mot de passe se change dans Vercel > Settings > Environment Variables (ADMIN_PASSWORD), puis Redeploy." });
  adminAccount = { username: admin.username, hash: await bcrypt.hash(nextPw, 12) };
  tryWrite(ADMIN_FILE, JSON.stringify(adminAccount), 0o600);
  setAuthCookie(res, makeToken(admin.username), SESSION_MS); // stay logged in on this device
  res.json({ ok: true });
});

// Photo upload
const MIME_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({
  storage: multer.diskStorage({
    // Created on first upload (not at startup), so an unwritable disk can never crash the site.
    destination: (req, file, cb) => fs.mkdir(UPLOAD_DIR, { recursive: true }, (err) => cb(err, UPLOAD_DIR)),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${MIME_EXT[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => cb(null, !!MIME_EXT[file.mimetype]),
});
app.post('/api/admin/upload', requireAdmin, (req, res) => {
  upload.array('images', 10)(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Chaque photo doit faire moins de 5 Mo.' : "Échec de l'envoi." });
    const ok = [];
    for (const f of req.files || []) {
      // Check the file really is an image (magic bytes), not just named like one.
      const buf = Buffer.alloc(12); const fd = fs.openSync(f.path, 'r'); fs.readSync(fd, buf, 0, 12, 0); fs.closeSync(fd);
      const isImg = (buf[0] === 0xff && buf[1] === 0xd8) || buf.toString('hex', 0, 8) === '89504e470d0a1a0a' ||
        (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP');
      if (isImg) ok.push(`/uploads/${f.filename}`); else fs.unlinkSync(f.path);
    }
    if (!ok.length) return res.status(400).json({ error: 'Envoyez des photos JPG, PNG ou WEBP.' });
    res.json({ urls: ok });
  });
});

/* ---------------- Fallbacks ---------------- */
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.get('/admin*', (req, res) => res.sendFile(path.join(ROOT, 'public', 'admin', 'index.html')));
app.get('*', (req, res) => res.sendFile(path.join(ROOT, 'public', 'index.html')));

if (require.main === module) {
  app.listen(PORT, () => console.log(`WEBYA NFC: http://localhost:${PORT}  (admin: /admin)`));
}
module.exports = app;
