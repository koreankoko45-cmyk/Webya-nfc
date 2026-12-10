// Generates original SVG product illustrations for the seed catalogue.
// Run: node scripts/gen-images.js
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'public', 'images', 'products');
fs.mkdirSync(OUT, { recursive: true });

const GOLD = '#D4AF37';
const nfcWaves = (x, y, s, color) => `
  <g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round">
    <path d="M0 -14 a20 20 0 0 1 0 28"/><path d="M12 -26 a36 36 0 0 1 0 52"/><path d="M24 -38 a52 52 0 0 1 0 76"/>
  </g>`;

const bg = (id, a, b) => `
  <defs>
    <radialGradient id="bg${id}" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>
    <linearGradient id="shine${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient>
    <filter id="sh${id}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="24" stdDeviation="22" flood-color="#1a0633" flood-opacity=".35"/></filter>
  </defs>
  <rect width="800" height="800" fill="url(#bg${id})"/>`;

function card({ id, fill, ink, accent = GOLD, label = 'WEBYA', sub = 'NFC', view }) {
  const W = 560, H = 353;
  let body;
  if (view === 'front') {
    body = `
      <g transform="translate(400 400) rotate(-8)" filter="url(#sh${id})">
        <rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" rx="26" fill="${fill}"/>
        <rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" rx="26" fill="url(#shine${id})"/>
        <text x="${-W/2+44}" y="${-H/2+78}" font-family="Georgia,serif" font-size="44" font-weight="700" letter-spacing="6" fill="${ink}">${label}</text>
        <text x="${-W/2+46}" y="${-H/2+112}" font-family="Arial,sans-serif" font-size="18" letter-spacing="8" fill="${accent}">${sub}</text>
        ${nfcWaves(W/2-110, 0, 1.4, accent)}
        <line x1="${-W/2+44}" y1="${H/2-70}" x2="${-W/2+220}" y2="${H/2-70}" stroke="${accent}" stroke-width="3"/>
        <text x="${-W/2+44}" y="${H/2-38}" font-family="Arial,sans-serif" font-size="20" letter-spacing="3" fill="${ink}" opacity=".85">YOUR NAME</text>
      </g>`;
  } else if (view === 'back') {
    let qr = '';
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
      if (((r * 7 + c * 3 + r * c) % 3 === 0) || (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3))
        qr += `<rect x="${c*12}" y="${r*12}" width="11" height="11" fill="${ink}"/>`;
    }
    body = `
      <g transform="translate(400 400) rotate(6)" filter="url(#sh${id})">
        <rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" rx="26" fill="${fill}"/>
        <rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" rx="26" fill="url(#shine${id})"/>
        <g transform="translate(${-W/2+50} ${-54})">${qr}</g>
        <text x="${W/2-44}" y="${-20}" text-anchor="end" font-family="Georgia,serif" font-size="30" font-weight="700" letter-spacing="4" fill="${ink}">TAP TO CONNECT</text>
        <text x="${W/2-44}" y="${22}" text-anchor="end" font-family="Arial,sans-serif" font-size="16" letter-spacing="5" fill="${accent}">WE MAKE IT SIMPLE.</text>
        ${nfcWaves(W/2-90, 90, 0.9, accent)}
      </g>`;
  } else { // tap
    body = `
      <g filter="url(#sh${id})">
        <g transform="translate(470 330) rotate(12)">
          <rect x="-120" y="-230" width="240" height="460" rx="38" fill="#14062a"/>
          <rect x="-108" y="-216" width="216" height="432" rx="28" fill="#f7f3ff"/>
          <circle cx="0" cy="-90" r="44" fill="#7B3FE4" opacity=".18"/>
          <circle cx="0" cy="-90" r="26" fill="#7B3FE4"/>
          <rect x="-70" y="-20" width="140" height="14" rx="7" fill="#2a0a4a" opacity=".8"/>
          <rect x="-50" y="8" width="100" height="10" rx="5" fill="#2a0a4a" opacity=".35"/>
          <rect x="-80" y="50" width="160" height="34" rx="17" fill="${GOLD}"/>
          <rect x="-80" y="96" width="160" height="34" rx="17" fill="#7B3FE4" opacity=".25"/>
        </g>
        <g transform="translate(300 520) rotate(-14) scale(.72)">
          <rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" rx="26" fill="${fill}"/>
          <rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" rx="26" fill="url(#shine${id})"/>
          <text x="${-W/2+44}" y="${-H/2+78}" font-family="Georgia,serif" font-size="44" font-weight="700" letter-spacing="6" fill="${ink}">${label}</text>
          ${nfcWaves(W/2-110, 0, 1.4, accent)}
        </g>
      </g>
      ${nfcWaves(420, 470, 1.6, '#ffffff')}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">${bg(id, '#f4eefc', '#d9c9f5')}${body}</svg>`;
}

function bracelet({ id, band, accent = GOLD, view, leather = false }) {
  let body;
  const plate = `<rect x="-62" y="-26" width="124" height="52" rx="12" fill="${accent}"/>
    <text x="0" y="8" text-anchor="middle" font-family="Georgia,serif" font-size="20" font-weight="700" letter-spacing="3" fill="#2a0a4a">WEBYA</text>`;
  if (view === 'front') {
    body = `
      <g transform="translate(400 410)" filter="url(#sh${id})">
        <ellipse cx="0" cy="0" rx="250" ry="170" fill="none" stroke="${band}" stroke-width="74"/>
        <ellipse cx="0" cy="-6" rx="250" ry="170" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="10"/>
        ${leather ? `<ellipse cx="0" cy="0" rx="250" ry="170" fill="none" stroke="${accent}" stroke-opacity=".6" stroke-width="2" stroke-dasharray="8 10"/>` : ''}
        <g transform="translate(0 170)">${plate}</g>
      </g>`;
  } else if (view === 'side') {
    body = `
      <g transform="translate(400 400) rotate(-18)" filter="url(#sh${id})">
        <rect x="-300" y="-46" width="600" height="92" rx="46" fill="${band}"/>
        <rect x="-300" y="-46" width="600" height="92" rx="46" fill="url(#shine${id})"/>
        ${leather ? `<rect x="-286" y="-34" width="572" height="68" rx="34" fill="none" stroke="${accent}" stroke-opacity=".6" stroke-width="2" stroke-dasharray="8 10"/>` : ''}
        ${Array.from({ length: 6 }, (_, i) => `<circle cx="${-240 + i * 34}" cy="0" r="7" fill="#000" opacity=".22"/>`).join('')}
        <g transform="translate(110 0)">${plate}</g>
        ${nfcWaves(220, 0, .7, '#fff')}
      </g>`;
  } else {
    body = `
      <g filter="url(#sh${id})">
        <g transform="translate(500 300) rotate(-20)">
          <rect x="-110" y="-210" width="220" height="420" rx="36" fill="#14062a"/>
          <rect x="-98" y="-198" width="196" height="396" rx="26" fill="#f7f3ff"/>
          <circle cx="0" cy="-80" r="24" fill="#7B3FE4"/>
          <rect x="-64" y="-20" width="128" height="12" rx="6" fill="#2a0a4a" opacity=".8"/>
          <rect x="-72" y="40" width="144" height="32" rx="16" fill="${GOLD}"/>
        </g>
        <g transform="translate(320 520)">
          <ellipse cx="0" cy="0" rx="170" ry="90" fill="none" stroke="${band}" stroke-width="56"/>
          <g transform="translate(0 -90) scale(.85)">${plate}</g>
        </g>
      </g>
      ${nfcWaves(410, 410, 1.5, '#ffffff')}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">${bg(id, '#f6f1fd', '#dccdf6')}${body}</svg>`;
}

const files = {
  'card-black-front.svg': card({ id: 'a', fill: '#121212', ink: '#ffffff', view: 'front' }),
  'card-black-back.svg': card({ id: 'b', fill: '#121212', ink: '#ffffff', view: 'back' }),
  'card-black-tap.svg': card({ id: 'c', fill: '#121212', ink: '#ffffff', view: 'tap' }),
  'bracelet-black-front.svg': bracelet({ id: 'd', band: '#18181b', view: 'front' }),
  'bracelet-black-side.svg': bracelet({ id: 'e', band: '#18181b', view: 'side' }),
  'bracelet-black-tap.svg': bracelet({ id: 'f', band: '#18181b', view: 'tap' }),
};

for (const [name, svg] of Object.entries(files)) fs.writeFileSync(path.join(OUT, name), svg);
console.log(`Wrote ${Object.keys(files).length} images to ${OUT}`);
