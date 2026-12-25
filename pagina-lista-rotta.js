// MB21 · la Lista Nomi con la veste de «La rotta» (Ignazio 25/12/2026: «una singola pagina per volta», poi «si costruisci» al disegno della Lista Nomi).
// Il cielo dei nomi: ogni stella è un nome, la cometa al centro è chi guarda; più la stella è vicina e luminosa, più di recente c'è stato un contatto.
// Quattro tasti per il tempo passato (30 giorni, 1-6 mesi, Oltre 6 mesi, Mai) lasciano nell'elenco solo quei nomi; «Da riprendere adesso» propone una
// persona sola, con il perché. Mentre si cerca restano solo la ricerca e i nomi trovati.
// Cambia la veste, non i dati: letture, ricerca, filtri, ordine, card, menu e «Scarica nomi e numeri» sono quelli di pagina-lista.js, che passa di qui con
// listaRotta(). Sul computer i filtri stanno in una colonna a sinistra, con le voci di «Altri» già in vista. I conti sono in lista.js (fasciaDi, contaFasce,
// daRiprendere), i colori in index.html (`.rt`, `.rt-ag`, `.rt-ls`). Si carica dopo pagina-rotta.js e pagina-lista.js: solo definizioni.

// Per tornare alla Lista verde basta false.
const LISTA_ROTTA = true;
function listaRotta() { return LISTA_ROTTA && typeof OGGI_V5 !== 'undefined' && OGGI_V5; }
// `conti` = quanti nomi per fascia (con il filtro scelto); `proposta` = la persona di «Da riprendere adesso»; `mossa` = la cometa è già entrata una volta
const RL = { conti: null, proposta: null, mossa: false };
const RL_FASCE = { vicini: '30 giorni', mesi: '1-6 mesi', oltre: 'Oltre 6 mesi', mai: 'Mai' };
const RL_ALTRI = ['ex', 'unlinked', 'archiviati'];   // «Senza categoria» no: la strada è una sola, «Da catalogare» (Lista Nomi L5)
const RL_ICONE = { lista: 'lista', prospect: 'prospect', partner: 'partner', clienti: 'cliente', ex: 'ex', unlinked: 'unlinked', archiviati: 'archiviato' };   // solo nella colonna del computer
const RL_STELLE = 400;   // le stelle disegnate, al massimo: con più nomi le proporzioni restano quelle vere
const vesteLista = html => (listaRotta() ? `<div class="rt rt-ag rt-ls ${aspettoAdesso()}">${html}</div>` : html);
const rlNumero = n => Number(n).toLocaleString('it-IT', { useGrouping: 'always' });

// ── I pezzi della pagina ──
function rlFiltri(conti) {
  const F = MB21Lista.FILTRI, scelto = k => LS.filtro === k;
  const tasto = (k, classe = '') => `<button data-filtro="${k}" class="${classe}${scelto(k) ? ' scelto' : ''}" aria-pressed="${scelto(k)}"><b class="rt-num">${rlNumero(conti[k])}</b><span>${ic(RL_ICONE[k])}${esc(F[k].etichetta)}</span></button>`;
  const altro = RL_ALTRI.find(scelto), corto = { ex: 'Ex', unlinked: 'Non coll.', archiviati: 'Archiviati' };
  return `<div class="chips">${['lista', 'prospect', 'partner', 'clienti'].map(k => tasto(k)).join('')}${RL_ALTRI.map(k => tasto(k, 'rl-altro')).join('')}
    <button id="altri" class="${altro ? 'scelto' : ''}"><b class="rt-num">${rlNumero(altro ? conti[altro] : RL_ALTRI.reduce((s, k) => s + conti[k], 0))}</b>${altro ? corto[altro] : 'Altri'} ▾</button></div>`;
}
// La scritta accanto al cielo: { n, cosa, sotto }
function rlScritta(conti, fascia) {
  const cosa = { vicini: 'contattati negli ultimi 30 giorni', mesi: 'contattati da 1 a 6 mesi fa', oltre: 'fermi da oltre 6 mesi', mai: 'mai contattati' }, k = fascia || 'vicini', tot = conti.totale;
  return { n: conti[k], cosa: cosa[k], sotto: `${k === 'vicini' && conti.futuri ? 'o già in programma, ' : ''}su ${rlNumero(tot)} ${tot === 1 ? 'nome' : 'nomi'}` };
}
function rlFasce(conti, fascia) {
  return `<div class="rl-fasce" role="group" aria-label="Da quanto tempo non vi sentite">${Object.entries(RL_FASCE).map(([k, nome]) =>
    `<button data-rl-fascia="${k}" aria-pressed="${fascia === k}"><b class="rt-num">${rlNumero(conti[k])}</b>${nome}</button>`).join('')}</div>`;
}
// Una persona sola, scelta tra i Prospect con il numero (MB21Lista.daRiprendere). Non con «Tutti» i partner, né dove si guarda soltanto
function rlTrova() {
  if (vediTutti() || ST.offline || !['lista', 'prospect'].includes(LS.filtro)) return null;
  const via = saltateAdesso().filter(k => k.startsWith('riprendi|')).map(k => k.split('|')[1]);
  return MB21Lista.daRiprendere(LS.righe, { utenteId: visto().id, oggi: MB21Coda.oggiRoma(), via });
}
function rlPropostaHtml(p) {
  if (!p) return '';
  return `<div class="rt-azione rl-riprendi"><small>Da riprendere adesso</small><h2><button data-rl="scheda">${esc(p.riga.nome)} <em>›</em></button></h2><p>${esc(p.perche)}</p>
    <div class="rt-tasti"><a class="rt-si" href="tel:${esc(numeroDaChiamare(p.riga.telefono) || '')}" data-rl="chiama">${ic('contatto')}Chiama</a><button data-rl="dopo" title="Torna fra 2 ore">Più tardi</button><button data-rl="ignora" title="Per oggi non torna; il nome resta nella Lista">Ignora</button></div></div>`;
}
// «Da catalogare» e «Da completare»: stessi numeri e stesse pagine delle righe di prima (stessi id), una accanto all'altra
function rlDaSistemare() {
  const cat = ST.catalogo, voci = [];
  if (cat && ST.stato && (cat.totale || ST.stato.catalogati_oggi)) voci.push(['lista-catalogo', cat.totale ? 'catalogare' : 'fatto', 'Da catalogare', catalogoOggi(cat), catalogoSotto(cat)]);
  const coda = codaCompleta().length;
  if (coda) voci.push(['lista-completa', 'persona', 'Da completare', coda, 'schede senza il sesso o la città']);
  return !voci.length ? '' : `<div class="rl-duo">${voci.map(([id, icona, nome, n, sotto]) => `<button id="${id}" title="${esc(sotto)}">${ic(icona)}<span>${nome}</span>${n ? `<b class="rt-num">${rlNumero(n)}</b>` : ''}</button>`).join('')}</div>`;
}
function rlPagina(filtri) {
  const conti = RL.conti = MB21Lista.contaFasce(LS.righe, { filtro: LS.filtro, utenteId: utentiLista(), admin: eAdmin(), codici: codiciQui(), oggi: MB21Coda.oggiRoma() });
  if (!conti.totale && LS.fascia) { LS.fascia = null; rlOrdine(); }   // un filtro vuoto non ha i tasti del tempo
  RL.proposta = rlTrova();
  const s = rlScritta(conti, LS.fascia), vuota = !filtri.lista && !vediTutti();
  const primo = `<div class="rt-azione"><small>Il primo passo</small><h2>Un nome nella Lista</h2><p>Basta il nome di una persona che conosci: il resto si aggiunge quando vuoi.</p><div class="rt-tasti"><button class="rt-si" data-rl="nuovo">Aggiungi un nome</button></div></div>`;
  const cielo = conti.totale ? `<div class="rt-cielo rl-cielo"><svg class="rl-scena" aria-hidden="true"></svg><div class="rl-scritta"><b class="rt-num${conti[LS.fascia || 'vicini'] > 999 ? ' l' : ''}">${rlNumero(s.n)}</b><span><strong>${s.cosa}</strong><small>${s.sotto}</small></span></div></div>${rlFasce(conti, LS.fascia)}` : '';
  return vesteLista(`<div class="ls-testa v5-testa">${testataV5({ sinistra: '<button class="v5-indietro" id="v5-indietro">‹ Oggi</button>', titolo: 'Lista Nomi',
    comandi: `${chipPartnerSelect()}<button class="v5-piu" id="nuovo" aria-label="Nuovo contatto">${ic('piu')}</button>` })}
    <div class="rl-lato"><div class="cerca">${ic('cerca')}<input id="cerca" type="search" placeholder="Nome, numero, professione o località" aria-label="Cerca nella Lista" value="${esc(LS.testo)}" autocomplete="off">
      <button id="svuota" ${LS.testo ? '' : 'hidden'} aria-label="Svuota">${ic('chiudi')}</button></div>${rlFiltri(filtri)}</div></div>
    <div class="rl-su"${rlSoloElenco() ? ' hidden' : ''}>${cielo}${vuota ? primo : rlPropostaHtml(RL.proposta)}${rlDaSistemare()}</div>
    <div class="rl-centro"><div id="elenco"></div><div id="fondo"></div></div>`) + versione();
}

// ── Il cielo dei nomi ──
// Quattro fasce attorno alla cometa, dalla più vicina: `conti` dice quante stelle ha ognuna. Le stelle stanno sempre nello stesso posto (caso con il seme).
// Sul telefono e sull'iPad a sinistra c'è la scritta (`vuoto`), sul computer la scritta è sotto e il cielo è tutto per le stelle.
function rlScena(conti, fascia, W, H) {
  const alto = H > 300, medio = !alto && W > 500, vuoto = alto ? 0 : medio ? 280 : Math.min(164, W * .47), z = x => x.toFixed(1);
  const cx = alto ? W / 2 : vuoto + (W - vuoto) * .53, cy = alto ? H * .53 : H / 2, m = alto ? W / 420 : medio ? H / 156 : 1, el = alto ? .86 : .8;
  const r = (alto ? [40, 68, 106, 154, 206] : [31, 49, 72, 104, 150]).map(x => x * m), k = alto ? 1.25 : medio ? 1.3 : 1;
  const chiavi = Object.keys(RL_FASCE), scelta = chiavi.indexOf(fascia), quota = Math.min(1, RL_STELLE / Math.max(1, conti.totale));
  const luce = [1, .9, .62, .4], raggio = [2.7, 2.1, 1.6, 1.2];
  let seme = 7, u = '';
  const caso = () => { seme = (seme + 0x6D2B79F5) | 0; let t = Math.imul(seme ^ (seme >>> 15), 1 | seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < 3; i++) {
    const su = scelta >= 0 && (i === scelta || i === scelta - 1);
    u += `<ellipse cx="${z(cx)}" cy="${z(cy)}" rx="${z(r[i + 1])}" ry="${z(r[i + 1] * el)}" fill="none" stroke="${su ? '#FFC94A' : '#3A4888'}" stroke-width="${su ? 2 : 1.3}"${su ? '' : ' stroke-dasharray="1 7" stroke-linecap="round"'}/>`;
  }
  chiavi.forEach((f, i) => {
    const n = conti[f] ? Math.max(1, Math.round(conti[f] * quota)) : 0, qui = scelta === i;
    for (let j = 0; j < n; j++) {
      const g = z((raggio[i] + caso() * .6 + (qui ? .8 : 0)) * k);
      let x, y, giri = 0, dentro = false;
      while (!dentro && giri++ < 40) {
        const a = caso() * Math.PI * 2, d = r[i] + 4 + (r[i + 1] - r[i] - 8) * Math.sqrt(caso());
        x = cx + Math.cos(a) * d; y = cy + Math.sin(a) * d * el;
        dentro = x > vuoto + 4 && x < W - 4 && y > 5 && y < H - 5;
      }
      if (dentro) u += `<circle cx="${z(x)}" cy="${z(y)}" r="${g}" fill="${qui ? '#FFC94A' : '#fff'}" opacity="${qui ? 1 : scelta >= 0 ? .22 : luce[i]}"/>`;
    }
  });
  const w = 10 * (alto ? 1.3 : k), R = r[0] * .62, P = a => [cx + Math.cos(a) * R, cy + Math.sin(a) * R * el], da = 2.4, fin = 6.1, su = [], giu = [];
  for (let i = 0; i <= 80; i++) {
    const q = i / 80, a = da + (fin - da) * q, p = P(a), s = P(a + .01), n = Math.hypot(s[0] - p[0], s[1] - p[1]) || 1, e = w * q ** 1.4, dx = -(s[1] - p[1]) / n * e, dy = (s[0] - p[0]) / n * e;
    su.push([p[0] + dx, p[1] + dy]); giu.unshift([p[0] - dx, p[1] - dy]);
  }
  const t = P(fin), c = P(da);
  return `${u}<defs><linearGradient id="rl-scia" gradientUnits="userSpaceOnUse" x1="${z(c[0])}" y1="${z(c[1])}" x2="${z(t[0])}" y2="${z(t[1])}"><stop stop-color="#FFC94A" stop-opacity=".05"/><stop offset="1" stop-color="#FFC94A"/></linearGradient>
    <radialGradient id="rl-alone"><stop stop-color="#FFC94A" stop-opacity=".5"/><stop offset="1" stop-color="#FFC94A" stop-opacity="0"/></radialGradient></defs>
    <g class="rl-cometa" style="transform-origin:${z(cx)}px ${z(cy)}px"><circle cx="${z(t[0])}" cy="${z(t[1])}" r="${z(w * 3.2)}" fill="url(#rl-alone)"/><polygon points="${su.concat(giu).map(p => p.map(z).join()).join(' ')}" fill="url(#rl-scia)"/><circle cx="${z(t[0])}" cy="${z(t[1])}" r="${z(w)}" fill="#FFC94A"/></g>`;
}
function rlDipingi() {
  const s = app.querySelector('.rl-scena');
  if (!s || !RL.conti || !s.clientWidth) return;   // nascosto (si sta cercando): si disegna quando torna
  const W = s.clientWidth, H = s.clientHeight;
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = rlScena(RL.conti, LS.fascia, W, H);
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', rlDipingi);

// ── I tocchi ──
// Con «1-6 mesi» e «Oltre 6 mesi» l'elenco parte da chi è fermo da più tempo; tolta la fascia torna l'ordine di prima (se nel frattempo non è stato cambiato a mano)
function rlOrdine() {
  const fermi = LS.fascia === 'mesi' || LS.fascia === 'oltre';
  if (fermi && LS.ordinePrima == null && LS.ordine !== 'fermi') { LS.ordinePrima = LS.ordine; LS.ordine = 'fermi'; }
  else if (!fermi && LS.ordinePrima != null) { if (LS.ordine === 'fermi') LS.ordine = LS.ordinePrima; LS.ordinePrima = null; }
}
function rlScegliFascia(k) {
  LS.fascia = LS.fascia === k ? null : k;
  rlOrdine();
  LS.mostrate = BLOCCO;
  disegnaLista();
  const b = app.querySelector(`[data-rl-fascia="${k}"]`);
  if (b) b.focus({ preventScroll: true });
}
function rlCollega() {
  const p = RL.proposta, vai = {
    scheda: () => apriScheda(p.riga.id),
    chiama: () => setTimeout(() => apriScheda(p.riga.id), 400),   // come in Oggi: parte la telefonata e intanto si apre la scheda, per segnare l'esito
    dopo: () => saltaProposta('riprendi|' + p.riga.id, false, rlRidisegna),
    ignora: () => saltaProposta('riprendi|' + p.riga.id, true, rlRidisegna),
    nuovo: () => scegliAggiungi() };
  app.querySelectorAll('[data-rl]').forEach(b => { b.onclick = () => vai[b.dataset.rl](); });
  app.querySelectorAll('[data-rl-fascia]').forEach(b => { b.onclick = () => rlScegliFascia(b.dataset.rlFascia); });
  rlDipingi();
  if (!RL.mossa && RL.conti && RL.conti.totale) { RL.mossa = true; const s = app.querySelector('.rl-scena'); if (s) { s.classList.add('entra'); s.addEventListener('animationend', () => s.classList.remove('entra')); } }   // una volta sola: rlDipingi ridisegna a ogni cambio di misura
}
// dopo «Più tardi», «Ignora» e la loro freccia: solo se si è ancora sull'elenco
function rlRidisegna() { if (ST.tab === 'lista' && !LS.contatto && document.getElementById('elenco')) disegnaLista(); }
// Mentre si cerca, o si scelgono i nomi da scaricare, restano la ricerca, i filtri e i nomi; poi il cielo torna
const rlSoloElenco = () => !!LS.testo.trim() || !!LS.esporta;
function rlCerca() {
  const su = app.querySelector('.rl-su'), cerco = rlSoloElenco();
  if (!su || su.hidden === cerco) return;
  su.hidden = cerco;
  if (cerco) window.scrollTo(0, 0); else rlDipingi();
}
