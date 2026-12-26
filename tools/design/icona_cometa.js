// L'icona dell'app (Ignazio 26/12/2026: «MB con la cometa 21»): fondo notte, MB bianco, la cometa gialla di «Oggi» con il 21.
// Rifà icone/icona-32, 180, 192 e 512.png. Serve Playwright con Chromium: node tools/design/icona_cometa.js [cartella di uscita]
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const RADICE = path.join(__dirname, '..', '..'), USCITA = process.argv[2] || path.join(RADICE, 'icone');
const GIALLO = '#FFC94A', NOTTE = '#16204B', z = x => x.toFixed(1);
const carattere = fs.readFileSync(path.join(RADICE, 'caratteri', 'archivo-titoli.woff2')).toString('base64');

// La scia: una curva che si allarga fino alla testa (centro 752,735, raggio 150)
const P = [[40, 850], [270, 880], [520, 850], [752, 735]], RAGGIO = 150;
const punto = t => [0, 1].map(k => (1 - t) ** 3 * P[0][k] + 3 * (1 - t) ** 2 * t * P[1][k] + 3 * (1 - t) * t * t * P[2][k] + t ** 3 * P[3][k]);
const su = [], giu = [];
for (let i = 0; i <= 120; i++) {
  const t = i / 120, a = punto(Math.max(0, t - .004)), b = punto(Math.min(1, t + .004)), c = punto(t);
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]), l = 138 * t ** 1.25, x = -(b[1] - a[1]) / n * l, y = (b[0] - a[0]) / n * l;
  su.push([c[0] + x, c[1] + y]); giu.unshift([c[0] - x, c[1] - y]);
}
const scia = su.concat(giu).map(p => p.map(z).join()).join(' ');
const stelle = [[880, 130, 7, .6], [120, 150, 6, .45], [930, 470, 6, .4], [110, 660, 6, .4]].map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${o}"/>`).join('');
const svg = lato => `<svg xmlns="http://www.w3.org/2000/svg" width="${lato}" height="${lato}" viewBox="0 0 1024 1024"><defs>
  <linearGradient id="cielo" x2="0" y2="1"><stop stop-color="#0F1738"/><stop offset="1" stop-color="#1E2B66"/></linearGradient>
  <linearGradient id="scia" gradientUnits="userSpaceOnUse" x1="40" y1="850" x2="752" y2="735"><stop stop-color="${GIALLO}" stop-opacity=".1"/><stop offset=".75" stop-color="${GIALLO}"/></linearGradient>
  <radialGradient id="alone"><stop offset=".45" stop-color="${GIALLO}" stop-opacity=".45"/><stop offset="1" stop-color="${GIALLO}" stop-opacity="0"/></radialGradient></defs>
  <rect width="1024" height="1024" fill="url(#cielo)"/>${stelle}
  <g font-family="Archivo" font-weight="800" text-anchor="middle"><text x="512" y="520" font-size="480" fill="#fff" textLength="790" lengthAdjust="spacingAndGlyphs">MB</text>
  <circle cx="752" cy="735" r="250" fill="url(#alone)"/><polygon points="${scia}" fill="url(#scia)"/><circle cx="752" cy="735" r="${RAGGIO}" fill="${GIALLO}"/>
  <text x="752" y="789" font-size="152" fill="${NOTTE}">21</text></g></svg>`;

(async () => {
  const b = await chromium.launch();
  for (const lato of [32, 180, 192, 512]) {
    const p = await b.newPage({ viewport: { width: lato, height: lato } });
    await p.setContent(`<style>@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${carattere});font-weight:800}body{margin:0}svg{display:block}</style>${svg(lato)}`);
    await p.evaluate(() => document.fonts.load('800 20px Archivo', 'MB21'));
    await p.screenshot({ path: path.join(USCITA, `icona-${lato}.png`) });
    await p.close();
  }
  await b.close();
})();
