// Generates original "studio" SVG product renders for WEBYA NFC.
// Run: node scripts/gen-images.js
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'public', 'images', 'products');
fs.mkdirSync(OUT, { recursive: true });

const defs = (id) => `
<defs>
  <radialGradient id="stage${id}" cx="50%" cy="42%" r="70%">
    <stop offset="0" stop-color="#3a1468"/><stop offset=".45" stop-color="#1c0836"/><stop offset="1" stop-color="#08030f"/>
  </radialGradient>
  <radialGradient id="floor${id}" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="#d4af37" stop-opacity=".28"/><stop offset="1" stop-color="#d4af37" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="gold${id}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#f6e3a1"/><stop offset=".35" stop-color="#d4af37"/><stop offset=".7" stop-color="#a8831f"/><stop offset="1" stop-color="#f0d27a"/>
  </linearGradient>
  <linearGradient id="matte${id}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#2a2a30"/><stop offset=".5" stop-color="#121216"/><stop offset="1" stop-color="#050507"/>
  </linearGradient>
  <linearGradient id="sheen${id}" x1="0" y1="0" x2="1" y2=".6">
    <stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".06"/>
  </linearGradient>
  <linearGradient id="band${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#3a3a42"/><stop offset=".35" stop-color="#17171b"/><stop offset="1" stop-color="#060608"/>
  </linearGradient>
  <filter id="sh${id}" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="40" stdDeviation="34" flood-color="#000" flood-opacity=".6"/></filter>
  <filter id="glow${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
</defs>`;

const stage = (id) => `
  <rect width="1000" height="1000" fill="url(#stage${id})"/>
  <circle cx="500" cy="430" r="300" fill="#7b3fe4" opacity=".22" filter="url(#glow${id})"/>
  <ellipse cx="500" cy="800" rx="360" ry="60" fill="url(#floor${id})"/>`;

const waves = (x, y, s, stroke) => `
  <g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${stroke}" stroke-width="5" stroke-linecap="round">
    <path d="M0 -14 a20 20 0 0 1 0 28"/><path d="M12 -26 a36 36 0 0 1 0 52"/><path d="M24 -38 a52 52 0 0 1 0 76"/>
  </g>`;

const W = 600, H = 378;
const cardFront = (id) => `
  <rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" rx="30" fill="url(#matte${id})"/>
  <rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" rx="30" fill="url(#sheen${id})"/>
  <rect x="${-W/2+1.5}" y="${-H/2+1.5}" width="${W-3}" height="${H-3}" rx="29" fill="none" stroke="url(#gold${id})" stroke-opacity=".55" stroke-width="2"/>
  <text x="${-W/2+50}" y="${-H/2+88}" font-family="Helvetica,Arial,sans-serif" font-size="46" font-weight="800" letter-spacing="10" fill="url(#gold${id})">WEBYA</text>
  <text x="${-W/2+52}" y="${-H/2+124}" font-family="Helvetica,Arial,sans-serif" font-size="17" letter-spacing="9" fill="#c9bde6" opacity=".8">NFC</text>
  ${waves(W/2-120, 0, 1.5, `url(#gold${id})`)}
  <text x="${-W/2+50}" y="${H/2-46}" font-family="Helvetica,Arial,sans-serif" font-size="15" letter-spacing="6" fill="#c9bde6" opacity=".7">WE MAKE IT SIMPLE.</text>`;

const cardBack = (id) => `
  <rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" rx="30" fill="url(#matte${id})"/>
  <rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" rx="30" fill="url(#sheen${id})"/>
  <rect x="${-W/2+1.5}" y="${-H/2+1.5}" width="${W-3}" height="${H-3}" rx="29" fill="none" stroke="url(#gold${id})" stroke-opacity=".55" stroke-width="2"/>
  <circle cx="0" cy="-30" r="62" fill="none" stroke="url(#gold${id})" stroke-width="3"/>
  ${waves(-16, -30, 1.1, `url(#gold${id})`)}
  <text x="0" y="90" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="10" fill="#fff">TAP TO CONNECT</text>
  <text x="0" y="128" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="14" letter-spacing="8" fill="url(#gold${id})">WEBYA NFC</text>`;

const plate = (id) => `
  <rect x="-70" y="-28" width="140" height="56" rx="14" fill="url(#gold${id})"/>
  <rect x="-70" y="-28" width="140" height="56" rx="14" fill="url(#sheen${id})"/>
  <text x="0" y="8" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="20" font-weight="800" letter-spacing="5" fill="#1a0633">WEBYA</text>`;

const braceletRing = (id) => `
  <ellipse cx="0" cy="0" rx="270" ry="180" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="92" transform="translate(0 14)"/>
  <ellipse cx="0" cy="0" rx="270" ry="180" fill="none" stroke="url(#band${id})" stroke-width="86"/>
  <ellipse cx="0" cy="-30" rx="268" ry="172" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="6"/>
  <ellipse cx="0" cy="0" rx="226" ry="140" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="4"/>
  <g transform="translate(0 180)">${plate(id)}</g>`;

const braceletSide = (id) => `
  <rect x="-330" y="-50" width="660" height="100" rx="50" fill="url(#band${id})"/>
  <rect x="-330" y="-50" width="660" height="100" rx="50" fill="url(#sheen${id})"/>
  ${Array.from({ length: 7 }, (_, i) => `<circle cx="${-270 + i * 36}" cy="0" r="7" fill="#000" opacity=".55"/>`).join('')}
  <g transform="translate(120 0)">${plate(id)}</g>
  ${waves(240, 0, .8, `url(#gold${id})`)}`;

const phone = (id) => `
  <rect x="-120" y="-240" width="240" height="480" rx="42" fill="#0a0a0d" stroke="#2c2c33" stroke-width="3"/>
  <rect x="-106" y="-226" width="212" height="452" rx="32" fill="#f5f0ff"/>
  <rect x="-36" y="-216" width="72" height="20" rx="10" fill="#0a0a0d"/>
  <circle cx="0" cy="-100" r="40" fill="url(#gold${id})"/>
  <rect x="-70" y="-36" width="140" height="14" rx="7" fill="#1a0633"/>
  <rect x="-50" y="-10" width="100" height="10" rx="5" fill="#1a0633" opacity=".35"/>
  <rect x="-80" y="34" width="160" height="38" rx="19" fill="#1a0633"/>
  <rect x="-80" y="84" width="160" height="38" rx="19" fill="#7b3fe4" opacity=".25"/>
  <rect x="-80" y="134" width="160" height="38" rx="19" fill="#7b3fe4" opacity=".15"/>`;

const svg = (id, body, transparent = false) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">${defs(id)}${transparent ? '' : stage(id)}${body}</svg>`;

const files = {
  'card-black-front.svg': svg('a', `<g transform="translate(500 470) rotate(-10)" filter="url(#sha)">${cardFront('a')}</g>`),
  'card-black-back.svg': svg('b', `<g transform="translate(500 470) rotate(7)" filter="url(#shb)">${cardBack('b')}</g>`),
  'card-black-tap.svg': svg('c', `
    <g filter="url(#shc)"><g transform="translate(600 430) rotate(10)">${phone('c')}</g>
    <g transform="translate(390 640) rotate(-16) scale(.66)">${cardFront('c')}</g></g>
    ${waves(520, 560, 1.7, '#d4af37')}`),
  'bracelet-black-front.svg': svg('d', `<g transform="translate(500 450)" filter="url(#shd)">${braceletRing('d')}</g>`),
  'bracelet-black-side.svg': svg('e', `<g transform="translate(500 470) rotate(-16)" filter="url(#she)">${braceletSide('e')}</g>`),
  'bracelet-black-tap.svg': svg('f', `
    <g filter="url(#shf)"><g transform="translate(620 400) rotate(-14)">${phone('f')}</g>
    <g transform="translate(380 640) scale(.62)">${braceletRing('f')}</g></g>
    ${waves(500, 520, 1.6, '#d4af37')}`),
  // Transparent cut-outs used in the homepage hero
  'hero-card.svg': svg('g', `<g transform="translate(500 500) rotate(-14)" filter="url(#shg)">${cardFront('g')}</g>`, true),
  'hero-bracelet.svg': svg('h', `<g transform="translate(500 500) scale(1.05)" filter="url(#shh)">${braceletRing('h')}</g>`, true),
};

for (const [name, s] of Object.entries(files)) fs.writeFileSync(path.join(OUT, name), s);
console.log(`Wrote ${Object.keys(files).length} images to ${OUT}`);
