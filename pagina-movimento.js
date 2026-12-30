// MB21 · il movimento dell'app (Ignazio 30/12/2026: animazioni fluide, «priorità a fluidità, prestazioni, accessibilità; evita animazioni inutili»).
// Un posto solo: chi disegna una pagina o apre un foglio non cambia e non sa niente di questo file. Si muove soltanto ciò che cambia posto per un tocco:
//   · la pagina nuova affiora (non quando si ridisegna da sola con gli stessi contenuti);
//   · un foglio sale, il pannello di lato scorre dal suo bordo, l'ombra si apre e si chiude;
//   · gli avvisi entrano e escono dal loro bordo;
//   · la voce della barra risponde al dito; ciò che si apre con «›» scende dalla sua riga.
// Le curve sono di Open Props (github.com/argyleink/open-props, licenza MIT, © Adam Argyle): se ne copiano tre, senza la libreria. Muove il motore del
// browser (Element.animate), solo opacità e posizione: niente di scaricato, nessun ricalcolo della pagina. Finito il movimento non resta nessuno stile addosso.
// Con «Riduci movimento» del dispositivo non si muove niente. Si carica dopo le pagine che vestono (pagina-rotta.js, pagina-veste-rotta.js).

// Per tornare a com'era basta false.
const MOVIMENTO = true;
const MV_CURVE = { entra: 'cubic-bezier(0, 0, .3, 1)', esce: 'cubic-bezier(.25, 0, .5, 1)', molla: 'cubic-bezier(.5, 1.25, .75, 1.25)' };   // --ease-out-3, --ease-1, --ease-elastic-out-3
const MV = { dove: null, attesa: false, ombra: null, titolo: '', aperto: null, premuto: null };

const mvRiduci = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const mvFermo = () => !MOVIMENTO || typeof Element === 'undefined' || !Element.prototype.animate || mvRiduci();
const mvScorre = () => (mvRiduci() ? 'auto' : 'smooth');   // per scrollTo e scrollIntoView, in tutte le pagine
function mvMuovi(el, passi, ms, curva = MV_CURVE.entra) { return el && !mvFermo() ? el.animate(passi, { duration: ms, easing: curva }) : null; }

// ── La pagina ── Dove si è, in una parola: se non cambia, la pagina si è solo ridisegnata e resta ferma
function mvDove() {
  if (typeof ST === 'undefined' || !ST.utente) return null;
  if (typeof LS !== 'undefined' && LS.contatto && app.querySelector('#scheda-cose')) return `scheda|${LS.contatto.id}|${LS.sezione}`;
  const dentro = ST.tab === 'oggi' ? (ST.vistaCatalogo ? 'catalogo' : [LV.vista, LV.area, LV.persona, LV.gradino].join())
    : ST.tab === 'agenda' ? AG.vista : ST.tab === 'report' ? `${RP.vista},${RP.linguetta}` : ST.tab === 'admin' ? AD.sezione : '';
  return `${ST.tab}|${dentro || ''}`;
}
const mvInAttesa = () => !!app.querySelector('.rt-attesa') || [...app.querySelectorAll('.vuoto')].some(x => /^(Carico|Leggo|Compilo)/.test(x.textContent.trim()));
function mvPagina() {
  if (MV.aperto) {   // una riga «›» appena toccata: il suo contenuto scende da lì
    const riga = app.querySelector(`[data-rt-apri="${MV.aperto}"][aria-expanded="true"]`); MV.aperto = null;
    if (riga) mvMuovi(riga.nextElementSibling, [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], 220);
  }
  const ora = mvDove(), prima = MV.dove, attesa = !/^scheda/.test(ora) && mvInAttesa(), eraAttesa = MV.attesa;
  // nella scheda la testata c'è subito e le linguette leggono da sole: non è un'attesa
  MV.dove = ora; MV.attesa = attesa && (ora !== prima || eraAttesa);
  if (!ora || attesa || (ora === prima && !eraAttesa)) return;   // «Carico…» compare subito; si muove una volta sola, quando c'è il contenuto
  const linguetta = prima && /^scheda/.test(ora) && ora.split('|')[1] === prima.split('|')[1];   // Dati, Azioni… della stessa persona: la testata sta ferma
  const pezzo = linguetta ? app.querySelector('#sezione') : app;
  const seguito = ora === prima;   // c'era «Carico…»: il titolo si vede già e resta fermo, affiora quello che c'è sotto
  if (!seguito) mvMuovi(pezzo, [{ opacity: 0 }, { opacity: 1 }], 200);
  // Sale solo ciò che non contiene pezzi fissati allo schermo: dentro un elemento che si sposta perderebbero il posto
  const dentro = linguetta ? [pezzo] : [...(app.querySelector(':scope > .rt') || app).children].slice(seguito ? 1 : 0, 12);
  dentro.filter(Boolean).forEach(x => {
    if (seguito) mvMuovi(x, [{ opacity: 0 }, { opacity: 1 }], 200);
    if (!x.matches('.ls-giro, .mb-linguetta') && !x.querySelector('.ls-giro, .mb-linguetta')) mvMuovi(x, [{ transform: 'translateY(8px)' }, { transform: 'none' }], 280);
  });
}

// ── I fogli e gli avvisi ──
const mvTitolo = velo => { const t = velo.querySelector('h3, .mc-testa b'); return t ? t.textContent : ''; };
function mvApreFoglio(velo) {
  const foglio = velo.firstElementChild, segue = MV.ombra;   // `segue`: un altro foglio si è chiuso un attimo fa
  if (segue) { segue.remove(); MV.ombra = null; }
  if (segue && MV.titolo === mvTitolo(velo)) return;   // è lo stesso foglio, ridisegnato
  if (!segue) mvMuovi(velo, [{ backgroundColor: 'transparent' }, {}], 200);
  if (!foglio) return;
  if (velo.classList.contains('lato')) return void mvMuovi(foglio, [{ transform: `translateX(${velo.classList.contains('destra') ? '' : '-'}100%)` }, { transform: 'none' }], 280);
  mvMuovi(foglio, [{ opacity: 0, transform: 'translateY(16px) scale(.98)' }, { opacity: 1, transform: 'none' }], 240);
}
// Il foglio sparisce subito, come sempre (chi l'ha chiuso può già aprire altro); si schiarisce solo l'ombra, che non prende tocchi
function mvChiudeFoglio(velo) {
  if (mvFermo()) return;
  if (MV.ombra) MV.ombra.remove();
  const o = MV.ombra = document.createElement('div');
  o.className = `mv-ombra${velo.classList.contains('rf') ? (velo.classList.contains('chiaro') ? ' chiaro' : ' scuro') : ''}`;
  MV.titolo = mvTitolo(velo);
  document.body.appendChild(o);
  mvMuovi(o, [{ opacity: 1 }, { opacity: 0 }], 160, MV_CURVE.esce).onfinish = () => { o.remove(); if (MV.ombra === o) MV.ombra = null; };
}
const mvLato = el => (el.classList.contains('toast') ? 16 : -16);
function mvChiudeAvviso(el) {
  if (mvFermo() || el.dataset.mvVia) return;
  const c = el.cloneNode(true);
  c.dataset.mvVia = '1'; c.inert = true; c.setAttribute('aria-hidden', 'true'); c.removeAttribute('role');
  document.body.appendChild(c);
  mvMuovi(c, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${mvLato(c)}px)` }], 160, MV_CURVE.esce).onfinish = () => c.remove();
}
function mvCorpo(cambi) {
  const nodi = k => cambi.flatMap(x => [...x[k]]).filter(x => x.nodeType === 1), avviso = '.toast, .avviso-ricevuto';
  const entrati = nodi('addedNodes').filter(x => x.isConnected), usciti = nodi('removedNodes').filter(x => !x.isConnected);
  usciti.filter(x => x.matches('.velo')).slice(-1).forEach(mvChiudeFoglio);
  entrati.filter(x => x.matches('.velo')).forEach(mvApreFoglio);
  const nuovi = entrati.filter(x => x.matches(avviso) && !x.dataset.mvVia);
  if (!nuovi.length) usciti.filter(x => x.matches(avviso)).forEach(mvChiudeAvviso);   // un avviso nuovo prende il posto di quello di prima
  nuovi.forEach(x => mvMuovi(x, [{ opacity: 0, transform: `translateY(${mvLato(x)}px)` }, { opacity: 1, transform: 'none' }], 240));
}

// ── Il dito ──
function mvTocco(ev) {
  const t = ev.target && ev.target.closest ? ev.target : null;
  if (!t) return;
  const voce = t.closest('#tab button'), riga = t.closest('[data-rt-apri]'), titolo = t.closest('summary');
  if (voce) mvMuovi(voce.querySelector('svg'), [{ transform: 'scale(.84)' }, { transform: 'none' }], 300, MV_CURVE.molla);
  MV.aperto = riga && riga.getAttribute('aria-expanded') === 'false' ? riga.dataset.rtApri : null;
  MV.premuto = titolo ? titolo.parentElement : null;
}
// I «Perché?» e gli altri titoli che si aprono: solo se li ha aperti un tocco, non quando la pagina li ridisegna già aperti
function mvAperto(ev) {
  const d = ev.target;
  if (d !== MV.premuto || !d.open) return;
  MV.premuto = null;
  [...d.children].filter(x => x.tagName !== 'SUMMARY').forEach(x => mvMuovi(x, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], 200));
}

if (MOVIMENTO && typeof MutationObserver === 'function' && typeof app !== 'undefined' && app instanceof Node) {
  new MutationObserver(mvPagina).observe(app, { childList: true });
  new MutationObserver(mvCorpo).observe(document.body, { childList: true });
  document.addEventListener('click', mvTocco, true);
  document.addEventListener('toggle', mvAperto, true);
}
