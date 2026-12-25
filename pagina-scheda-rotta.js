// MB21 · la scheda della persona con la veste de «La rotta» (Ignazio 25/12/2026: «tutte le sottopagine devono essere allineate… le schede delle persone, tutto»).
// In alto la persona è una stella (le sue iniziali, nel colore della categoria) sulla sua orbita attorno alla cometa: la stessa distanza della Lista Nomi, più
// vicina = più tempo senza sentirsi; accanto, a parole, da quanto. Sotto i quattro modi di contattarla, i compiti e le linguette di sempre.
// Cambia la veste, non i dati: testata, linguette e sezioni sono quelle di pagina-lista.js, pagina-vendite.js e pagina-sharing.js, che passano di qui con
// vesteScheda(). Sul computer testata e compiti stanno in una colonna a sinistra e le sezioni a destra. I colori sono in index.html (`.rt`, `.rt-ag`, `.rt-sc`).
// Si carica dopo pagina-rotta.js e pagina-lista.js: solo definizioni.

// Per tornare alla scheda bianca basta false.
const SCHEDA_ROTTA = true;
function schedaRotta() { return SCHEDA_ROTTA && typeof OGGI_V5 !== 'undefined' && OGGI_V5 && typeof aspettoAdesso === 'function'; }
// `su` = la riga «‹ Lista Nomi», `lato` = testata e compiti, `centro` = linguette e sezione, `fondo` = versione e Precedente/Successivo
function vesteScheda(su, lato, centro, fondo) {
  return schedaRotta() ? `<div class="rt rt-ag rt-sc ${aspettoAdesso()}">${su}<div class="sc-due"><div class="sc-lato">${lato}</div><div class="sc-centro">${centro}</div></div>${fondo}</div>` : su + lato + centro + fondo;
}

const SC_ORBITE = ['mai', 'oltre', 'anno', 'mesi', 'vicini'];   // dalla più vicina alla cometa, come nella Lista
// Il cielo dietro la testata: la cometa in alto a destra, le cinque orbite, accesa quella della persona
function scCielo(c) {
  if (!schedaRotta()) return '';
  const qui = SC_ORBITE.indexOf(MB21Lista.fasciaDi(c, MB21Coda.oggiRoma())), W = 390, H = 170, cx = 334, cy = 58;
  let seme = 5, u = '';
  const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) u += `<circle cx="${(270 + caso() * 120).toFixed(1)}" cy="${(caso() * H).toFixed(1)}" r="${(.5 + caso()).toFixed(2)}" fill="#fff" opacity="${(.12 + caso() * .35).toFixed(2)}"/>`;
  SC_ORBITE.forEach((k, i) => {
    const r = 15 + i * 8, a = 2.3 + i * .1, su = i === qui;
    u += `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${(r * .9).toFixed(1)}" fill="none" stroke="${su ? '#FFC94A' : '#6F80CC'}" stroke-width="${su ? 1.6 : 1}" opacity="${su ? .9 : .4}"${su ? '' : ' stroke-dasharray="1 5" stroke-linecap="round"'}/>`;
    if (su) u += `<circle class="sc-stella" cx="${(cx + Math.cos(a) * r).toFixed(1)}" cy="${(cy + Math.sin(a) * r * .9).toFixed(1)}" r="4.5"/>`;
  });
  return `<svg class="sc-cielo" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><defs><radialGradient id="sc-alone"><stop stop-color="#FFC94A" stop-opacity=".55"/><stop offset="1" stop-color="#FFC94A" stop-opacity="0"/></radialGradient></defs>${u}
    <circle cx="${cx}" cy="${cy}" r="15" fill="url(#sc-alone)"/><circle cx="${cx}" cy="${cy}" r="5" fill="#FFC94A"/></svg>`;
}
// Da quanto non ci si sente: la stessa frase della card nella Lista Nomi
function scQuando(c) { return schedaRotta() ? `<div class="sc-quando">${esc(MB21Lista.fraseCard(c, MB21Coda.oggiRoma()).testo)}</div>` : ''; }
