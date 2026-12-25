// MB21 · Le altre pagine del Check con la veste de «La rotta» (Ignazio 25/12/2026: «Tutta la pagina check va allineata all'app»): Mese e le sue aree,
// Percorso e i suoi traguardi, i numeri del periodo, com'è andato il mese scorso, Modulo Core. «Il mio giorno» è in pagina-giorno-rotta.js.
// Cambia la veste, non i dati: le pagine sono disegnate dalle loro funzioni di sempre (pagina-dashboard.js, pagina-core.js, disegnaCheck in index.html),
// che passano di qui per due cose: vesteCheck (i colori) e ckCielo (il cielo in alto: una stella per ogni obiettivo, passo o abitudine, accesa quando è
// raggiunto, con il conto scritto a parole). I colori sono in index.html (`.rt`, `.rt-ag`, `.rt-ck`). Solo definizioni; si carica dopo pagina-giorno-rotta.js.

// Per tornare alle pagine bianche basta false.
const CHECK_ROTTA = true;
function checkRotta() { return CHECK_ROTTA && typeof OGGI_V5 !== 'undefined' && OGGI_V5 && typeof aspettoAdesso === 'function'; }
// `tipo` = la pagina, per le colonne sul computer (`rk-mese`, `rk-percorso`, `rk-numeri`, `rk-core`)
function vesteCheck(html, tipo = '') { return checkRotta() ? `<div class="rt rt-ag rt-gi rt-ck ${tipo} ${aspettoAdesso()}">${html}</div>` : html; }
// La testata delle pagine che non passano da testaCheckV5 (numeri del periodo, com'è andato, Modulo Core): il ritorno tiene il suo id
const ckTesta = ({ id, torna, titolo, sotto = '', chi = true }) => `<div class="v5-testa">${testataV5({ sinistra: `<button class="v5-indietro" id="${id}">‹ ${esc(torna)}</button>`,
  titolo: esc(titolo), sotto: esc(sotto), comandi: chi ? chipPartnerSelect() : '' })}</div>`;

// Il cielo: `stelle` = [[nome, accesa]], `frase` = che cosa si conta. Senza stelle non c'è. Con `core` è la costellazione delle 7 abitudini di «Il mio giorno»
function ckCielo(stelle, frase, core) {
  if (!checkRotta() || !stelle.length) return '';
  const su = stelle.filter(x => x[1]).length;
  return `<div class="rt-cielo rg-cielo rk-cielo"><svg class="rg-scena rk-scena" aria-hidden="true" data-core="${core ? 1 : ''}" data-stelle="${esc(JSON.stringify(stelle.map(([n, s]) => [n, s ? 1 : 0])))}"></svg>
    <div class="rg-conto"><p><b class="rt-num">${su}</b> <em class="rt-num">su ${stelle.length}</em></p><span>${esc(frase)}</span></div></div>`;
}
// Gli obiettivi del Mese o di un'area: solo le voci che ne hanno uno
const ckObiettivi = riquadri => riquadri.filter(r => !r.senzaObiettivo).map(r => [r.titolo, r.raggiunto]);
// Il percorso: i tre gradini e i livelli, dal primo all'ultimo; i nomi lunghi sono accorciati solo nel cielo
const CK_CORTI = { 'Leader 1° livello': 'Leader 1°', 'Executive Leader Club': 'Executive', 'Produttore Argento': 'Argento' };
const ckTraguardi = p => [...p.pc.gradini.map(g => [nomeGradino(g), g.fatto]), ...(p.lv ? p.lv.righe.map(r => [r.titolo, r.fatto]) : [])].map(([n, f]) => [CK_CORTI[n] || n, f]);
// Le 7 abitudini del Modulo Core, nell'ordine e coi nomi di RG_STELLE
const ckAbitudini = fatte => RG_STELLE.map((x, i) => [x[1], fatte[i]]);

function ckScena(stelle, W, H) {
  const largo = W > 600, z = x => x.toFixed(1), n = stelle.length, nomi = n <= 8, da = largo ? W * .36 : 34, a = W - (largo ? 60 : 38), G = largo ? 15 : 13;
  // una strada che sale da sinistra a destra, a zig-zag: i nomi stanno alternati sotto e sopra, così non si toccano
  const P = stelle.map((_, i) => { const t = n === 1 ? .6 : i / (n - 1); return [da + (a - da) * t, H * (.76 - .32 * t ** 1.4) + (i % 2 ? -1 : 1) * (nomi ? 11 : 9)]; });
  let seme = 11, u = '';
  const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (largo ? 100 : 46); i++) u += `<circle cx="${z(caso() * W)}" cy="${z(caso() * H)}" r="${(.5 + caso() * 1.1).toFixed(2)}" fill="#fff" opacity="${(.15 + caso() * .4).toFixed(2)}"/>`;
  u += `<defs><radialGradient id="rg-alone"><stop stop-color="#FFC94A" stop-opacity=".55"/><stop offset="1" stop-color="#FFC94A" stop-opacity="0"/></radialGradient></defs>
    <polyline points="${P.map(p => p.map(z).join()).join(' ')}" fill="none" stroke="#6F80CC" stroke-width="2.5" stroke-dasharray="1 8" stroke-linecap="round"/>`;
  stelle.forEach(([nome, su], i) => {
    const [x, y] = P[i], r = (su ? 14 : 10.5) * (nomi ? 1 : .8) * (largo ? 1.25 : 1), mezza = nome.length * G * .29, xt = Math.max(mezza + 6, Math.min(W - mezza - 6, x));
    let q = '';
    for (let j = 0; j < 8; j++) { const g = j * Math.PI / 4 - Math.PI / 2, e = j % 2 ? r * .32 : r; q += `${z(x + Math.cos(g) * e)},${z(y + Math.sin(g) * e)} `; }
    u += `${su ? `<circle cx="${z(x)}" cy="${z(y)}" r="${z(r * 1.9)}" fill="url(#rg-alone)"/>` : ''}<polygon points="${q}" fill="${su ? '#FFC94A' : '#16204B'}" stroke="${su ? '#FFC94A' : '#A9B6EC'}" stroke-width="1.8" stroke-linejoin="round"/>
      ${nomi ? `<text x="${z(xt)}" y="${z(i % 2 ? y - (largo ? 25 : 20) : y + (largo ? 37 : 30))}" text-anchor="middle" fill="${su ? '#fff' : '#C6CFF3'}" font-size="${G}" font-weight="${su ? 700 : 500}">${esc(nome)}</text>` : ''}`;
  });
  return u;
}
// Il cielo si disegna sulla misura vera, appena la pagina è scritta e quando cambia la finestra
function ckDipingi() {
  const s = app.querySelector('.rk-scena');
  if (!s) return;
  const W = s.clientWidth || 390, H = s.clientHeight || 226, stelle = JSON.parse(s.dataset.stelle);
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = s.dataset.core ? rgScena(new Set(RG_STELLE.filter((_, i) => stelle[i][1]).map(x => x[0])), W, H) : ckScena(stelle, W, H);
}
if (typeof MutationObserver === 'function' && typeof app !== 'undefined' && app instanceof Node) new MutationObserver(ckDipingi).observe(app, { childList: true });
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', ckDipingi);
