// MB21 · la Lista Nomi con la veste de «La rotta» (Ignazio 25/12/2026: «una singola pagina per volta», poi «si costruisci» al disegno della Lista Nomi).
// Il cielo dei nomi: ogni stella è un nome (le iniziali in un cerchio finché c'è posto, poi un puntino), senza gli archiviati; la cometa al centro è chi guarda; più la stella è vicina e luminosa, più tempo è passato
// dall'ultimo contatto, e vicino al centro c'è chi non è mai stato contattato (Ignazio 25/12/2026 sera; prima era il contrario). Toccando una stella
// compare il nome, e dal nome si apre la scheda. Cinque tasti per il tempo passato (30 giorni, 1-6 mesi, 6-12 mesi, Oltre 12 mesi, Mai) lasciano nell'elenco solo
// quei nomi; «Da riprendere adesso» propone una persona sola, con il perché. Mentre si cerca restano solo la ricerca e i nomi trovati.
// Cambia la veste, non i dati: letture, ricerca, filtri, ordine, card, menu e «Scarica nomi e numeri» sono quelli di pagina-lista.js, che passa di qui con
// listaRotta(). Sul computer i filtri stanno in una colonna a sinistra, con le voci di «Altri» già in vista. I conti sono in lista.js (fasciaDi, contaFasce,
// daRiprendere), i colori in index.html (`.rt`, `.rt-ag`, `.rt-ls`). Si carica dopo pagina-rotta.js e pagina-lista.js: solo definizioni.

// Per tornare alla Lista verde basta false.
const LISTA_ROTTA = true;
function listaRotta() { return LISTA_ROTTA && typeof OGGI_V5 !== 'undefined' && OGGI_V5; }
// `conti` = quanti nomi per fascia (con il filtro scelto); `proposta` = la persona di «Da riprendere adesso»; `mossa` = la cometa è già entrata una volta;
// `punti` = le stelle disegnate, ognuna con la sua persona; `stella` = quella toccata
const RL = { conti: null, proposta: null, mossa: false, punti: [], stella: null };
const RL_FASCE = { mai: 'Mai', oltre: 'Oltre 12 mesi', anno: '6-12 mesi', mesi: '1-6 mesi', vicini: '30 giorni' };
// Le orbite si leggono in due modi, a scelta (Ignazio 25/12/2026): da quanto tempo è passata l'ultima azione, o quanto manca alla prossima. Nel secondo al centro
// c'è chi non ne ha una, poi le scadute, poi quelle che vengono. La scelta resta su questo dispositivo.
const RL_FASCE_PROSSIMA = { senza: 'Senza', scadute: 'Scadute', sette: '7 giorni', trenta: '8-30 giorni', dopo: 'Oltre 30' };
const RL_ORBITE = { ultima: "ultima azione", prossima: 'prossima azione' }, CHIAVE_ORBITE = 'mb21_orbite';
function rlOrbite() {
  if (!LS.orbite) { let v = null; try { v = localStorage.getItem(CHIAVE_ORBITE); } catch (e) { /* vale l'ultima */ } LS.orbite = RL_ORBITE[v] ? v : 'ultima'; }
  return listaRotta() ? LS.orbite : 'ultima';
}
const rlNomiFasce = () => (rlOrbite() === 'prossima' ? RL_FASCE_PROSSIMA : RL_FASCE);
const rlNomeFascia = k => RL_FASCE[k] || RL_FASCE_PROSSIMA[k] || '';
function rlFrase(r) { return MB21Lista[rlOrbite() === 'prossima' ? 'fraseProssima' : 'fraseCard'](r, MB21Coda.oggiRoma()); }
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
const rlPrima = () => (rlOrbite() === 'prossima' ? 'sette' : 'vicini');   // la fascia che la scritta racconta quando non se n'è scelta una
// La scritta accanto al cielo: { n, cosa, sotto }
function rlScritta(conti, fascia) {
  const cosa = { vicini: 'contattati negli ultimi 30 giorni', mesi: 'contattati da 1 a 6 mesi fa', anno: 'fermi da 6 a 12 mesi', oltre: 'fermi da oltre 12 mesi', mai: 'mai contattati',
    sette: 'con un\'azione nei prossimi 7 giorni', trenta: 'con un\'azione tra 8 e 30 giorni', dopo: 'con un\'azione tra più di 30 giorni', scadute: 'con l\'azione scaduta', senza: 'senza una prossima azione' }, k = fascia || rlPrima(), tot = conti.totale;
  return { n: conti[k], cosa: cosa[k], sotto: `${k === 'vicini' && conti.futuri ? 'o già in programma, ' : ''}su ${rlNumero(tot)} ${tot === 1 ? 'nome' : 'nomi'}${conti.archiviati ? ', archiviati esclusi' : ''}` };
}
function rlFasce(conti, fascia) {
  return `<div class="rl-fasce" role="group" aria-label="${rlOrbite() === 'prossima' ? 'Quanto manca alla prossima azione' : 'Da quanto tempo non vi sentite'}">${Object.entries(rlNomiFasce()).map(([k, nome]) =>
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
  const conti = RL.conti = MB21Lista.contaFasce(LS.righe, { filtro: LS.filtro, utenteId: utentiLista(), admin: eAdmin(), codici: codiciQui(), oggi: MB21Coda.oggiRoma(), orbite: rlOrbite() });
  if (!conti.totale && LS.fascia) { LS.fascia = null; rlOrdine(); }   // un filtro vuoto non ha i tasti del tempo
  RL.proposta = rlTrova(); RL.stella = null;
  const s = rlScritta(conti, LS.fascia), vuota = !filtri.lista && !vediTutti();
  const primo = `<div class="rt-azione"><small>Il primo passo</small><h2>Un nome nella Lista</h2><p>Basta il nome di una persona che conosci: il resto si aggiunge quando vuoi.</p><div class="rt-tasti"><button class="rt-si" data-rl="nuovo">Aggiungi un nome</button></div></div>`;
  const cielo = conti.totale ? `<div class="rt-cielo rl-cielo"><svg class="rl-scena" aria-hidden="true"></svg><div class="rl-scritta"><b class="rt-num${conti[LS.fascia || rlPrima()] > 999 ? ' l' : ''}">${rlNumero(s.n)}</b><span><strong>${s.cosa}</strong><small>${s.sotto}</small></span></div></div><div class="rl-orbite"><button data-rl="orbite">Orbite: ${RL_ORBITE[rlOrbite()]} ▾</button></div>${rlFasce(conti, LS.fascia)}` : '';
  return vesteLista(`<div class="ls-testa v5-testa">${testataV5({ sinistra: '<button class="v5-indietro" id="v5-indietro">‹ Oggi</button>', titolo: 'Lista Nomi',
    comandi: `${chipPartnerSelect()}<button class="v5-piu" id="nuovo" aria-label="Nuovo contatto">${ic('piu')}</button>` })}
    <div class="rl-lato"><div class="cerca">${ic('cerca')}<input id="cerca" type="search" placeholder="Nome, numero, professione o località" aria-label="Cerca nella Lista" value="${esc(LS.testo)}" autocomplete="off">
      <button id="svuota" ${LS.testo ? '' : 'hidden'} aria-label="Svuota">${ic('chiudi')}</button></div>${rlFiltri(filtri)}</div></div>
    <div class="rl-su${LS.fascia ? ' rl-scelta' : ''}"${rlSoloElenco() ? ' hidden' : ''}>${cielo}${vuota ? primo : rlPropostaHtml(RL.proposta)}${rlDaSistemare()}</div>
    <div class="rl-centro"><div id="elenco"></div><div class="rl-binario"><div class="rl-lettere" role="group" aria-label="Vai alla lettera" hidden></div></div><div id="fondo"></div></div>`) + versione();
}

// ── Il cielo dei nomi ──
// Cinque fasce attorno alla cometa, dalla più vicina. Sul telefono e sull'iPad a sinistra c'è la scritta (`vuoto`), sul computer la scritta è sotto e il cielo è tutto per le stelle.
// Ogni orbita è larga secondo quanti nomi ha (`conti`), mai meno di 11 px: così le stelle non si ammassano, nemmeno vicino alla cometa.
function rlMisure(W, H, conti, fascia) {
  const alto = H > 300, medio = !alto && W > 500, vuoto = alto ? 0 : medio ? 280 : Math.min(164, W * .47), m = alto ? W / 420 : medio ? H / 172 : 1, el = alto ? .86 : .8;
  const cx = alto ? W / 2 : vuoto + (W - vuoto) * .53, cy = alto ? H * .53 : H / 2, r = (alto ? [38, 62, 90, 122, 158, 206] : [29, 44, 59, 75, 92, 150]).map(x => x * m);
  if (conti && conti.totale) {
    const fine = Math.min(r[5], Math.hypot(W - cx, H / 2 / el) * .9), min = 11 * m, area = fine ** 2 - r[0] ** 2, larghe = [];
    let da = r[0];
    const quota = f => { const q = conti[f] / conti.totale, s = fascia ? Math.max(.75, conti[fascia] / conti.totale) : 0; return !fascia ? q : f === fascia ? s : conti[fascia] === conti.totale ? 0 : q * (1 - s) / (1 - conti[fascia] / conti.totale); };   // quella scelta si allarga
    for (const f of Object.keys(rlNomiFasce())) { const a = Math.sqrt(da ** 2 + area * quota(f)); larghe.push(a - da); da = a; }
    for (let i = 0; i < 4; i++) r[i + 1] = r[i] + min + (fine - r[0] - 5 * min) * larghe[i] / (fine - r[0]);
  }
  return { alto, vuoto, el, k: alto ? 1.25 : medio ? 1.3 : 1, cx, cy, r };
}
// Le stelle: { f, x, y, g, riga }. `conti` dice quante ne ha ogni fascia, `conti.nomi` di chi sono: nella stessa fascia, la più vicina è il contatto più lontano nel tempo.
// Stanno sempre nello stesso posto (caso con il seme) e, finché c'è spazio, staccate tra loro per poterle toccare.
// Chi ci sta ha le iniziali in un cerchio (Ignazio 25/12/2026: «invece di mettere solo i puntini, mettere le iniziali dentro un cerchio»), in ogni orbita a
// cominciare da chi è ora di sentire (`p.sigla`); gli altri restano puntini. Con una fascia scelta i cerchi sono tutti per lei, che si allarga.
function rlPunti(conti, W, H, fascia) {
  const { alto, vuoto, el, k, cx, cy, r } = rlMisure(W, H, conti, fascia), quota = Math.min(1, RL_STELLE / Math.max(1, conti.totale)), raggio = [2.7, 2.2, 1.8, 1.5, 1.2], punti = [], messe = [];
  const R = alto ? 11.5 : k > 1 ? 11 : 9;   // il cerchio con le iniziali
  let seme = 7;
  const caso = () => { seme = (seme + 0x6D2B79F5) | 0; let t = Math.imul(seme ^ (seme >>> 15), 1 | seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // un posto libero nell'orbita i: `g` il raggio, `largo(giri)` lo spazio dagli altri; null se non si trova
  const posto = (i, g, bordo, largo, prove) => {
    const m = Math.min(bordo, (r[i + 1] - r[i]) / 2);
    for (let giri = 0; giri < prove; giri++) {
      const a = caso() * Math.PI * 2, d = r[i] + m + (r[i + 1] - r[i] - 2 * m) * Math.sqrt(caso()), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * el, l = largo(giri), b = Math.max(5, g + 2);
      if (x > vuoto + b && x < W - b && y > b && y < H - b && !messe.some(p => Math.hypot(p.x - x, p.y - y) < Math.max(l, p.sigla || g > 5 ? p.g + g + 1.5 : 0))) return { x, y, g, d };
    }
    return null;
  };
  const gruppi = Object.keys(rlNomiFasce()).map((f, i) => ({ f, i, n: conti[f] ? Math.max(1, Math.round(conti[f] * quota)) : 0, nomi: conti.nomi ? conti.nomi[f] : null, cerchi: [], resto: [] }));
  for (const u of gruppi) {
    if (!u.nomi || (fascia && u.f !== fascia)) continue;
    // al massimo metà dell'orbita ai cerchi, se non ci stanno tutti: l'altra metà serve ai puntini
    const area = Math.PI * el * (r[u.i + 1] ** 2 - r[u.i] ** 2), entrano = Math.floor(area * .5 / (Math.PI * (R + 1) ** 2)), max = u.n <= entrano * 1.4 ? u.n : Math.max(1, entrano);
    while (u.cerchi.length < max) { const p = posto(u.i, R, R, () => 0, 300); if (!p) break; p.sigla = true; p.f = u.f; u.cerchi.push(p); messe.push(p); }
  }
  const folla = fascia || gruppi.some(u => u.cerchi.length && u.cerchi.length < u.n) ? .62 : 1;   // accanto ai cerchi i puntini si fanno piccoli, e chi non ha posto non si disegna
  for (const u of gruppi) {
    for (let j = u.cerchi.length; j < u.n; j++) {
      const g = (raggio[u.i] + caso() * .6) * k * folla, p = posto(u.i, g, 4, giri => (giri < 12 ? 11 * k : giri < 40 ? 6 * k : folla < 1 ? 2 * g + 1.2 : 0), 200);
      if (p) { p.f = u.f; u.resto.push(p); messe.push(p); }
    }
    const vicini = (a, b) => a.d - b.d;   // nella sigla solo lettere e cifre: niente parentesi né mezze faccine
    [...u.cerchi.sort(vicini), ...u.resto.sort(vicini)].forEach((p, j) => { p.riga = u.nomi ? u.nomi[j] : null; if (p.sigla) p.sigla = iniziali(String(p.riga.nome || '').replace(/\uFE0F/g, '').replace(/[^\p{L}\p{M}\d\s]/gu, ' ').trim()); punti.push(p); });
  }
  return punti;
}
function rlScena(conti, fascia, W, H, punti = rlPunti(conti, W, H, fascia)) {
  const { alto, el, k, cx, cy, r } = rlMisure(W, H, conti, fascia), z = x => x.toFixed(1), chiavi = Object.keys(rlNomiFasce()), scelta = chiavi.indexOf(fascia), luce = [1, .9, .7, .5, .38];
  let u = '';
  for (let i = 0; i < 4; i++) {
    const su = scelta >= 0 && (i === scelta || i === scelta - 1);
    u += `<ellipse cx="${z(cx)}" cy="${z(cy)}" rx="${z(r[i + 1])}" ry="${z(r[i + 1] * el)}" fill="none" stroke="${su ? '#FFC94A' : '#3A4888'}" stroke-width="${su ? 2 : 1.3}"${su ? '' : ' stroke-dasharray="1 7" stroke-linecap="round"'}/>`;
  }
  const chiaro = ['#FFFFFF', '#DDE3FA', '#BDC7EE', '#A1ADDE', '#8C99D0'], misto = punti.some(p => p.sigla);
  for (const p of punti) {
    const qui = p.f === fascia;
    if (p.sigla) { u += rlSigla(p, qui ? '#FFC94A' : chiaro[chiavi.indexOf(p.f)]); continue; }
    u += `<circle cx="${z(p.x)}" cy="${z(p.y)}" r="${z(p.g + (qui ? .8 * k : 0))}" fill="${qui ? '#FFC94A' : '#fff'}" opacity="${qui ? 1 : scelta >= 0 ? .22 : luce[chiavi.indexOf(p.f)] * (misto ? .7 : 1)}"/>`;
  }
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
const rlSigla = (p, colore) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.g}" fill="${colore}" opacity="1"/><text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" dy=".36em" text-anchor="middle" font-size="${(p.g * .92).toFixed(1)}" font-weight="800" fill="#16204B">${esc(p.sigla)}</text>`;
function rlDipingi() {
  const s = app.querySelector('.rl-scena');
  if (!s || !RL.conti || !s.clientWidth) return;   // nascosto (si sta cercando): si disegna quando torna
  const W = s.clientWidth, H = s.clientHeight;
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  RL.punti = rlPunti(RL.conti, W, H, LS.fascia);
  s.innerHTML = rlScena(RL.conti, LS.fascia, W, H, RL.punti);
  rlNome();
}
// La stella più vicina al dito, entro 40 px: le stelle sono piccole, il dito no. Con una fascia scelta le sue hanno la precedenza su quelle spente
function rlVicina(punti, x, y, fascia) {
  let meglio = null, min = 40;
  for (const p of punti) { const d = Math.max(0, Math.hypot(p.x - x, p.y - y) - (p.sigla ? p.g : 0)) * (fascia && p.f !== fascia ? 2 : 1); if (p.riga && d < min) { min = d; meglio = p; } }
  return meglio;
}
// Il nome della stella toccata prende il posto della scritta (a sinistra, o sotto il cielo sul computer), con un filo che lo lega alla stella: così non copre le
// altre stelle, e si può passare da una all'altra. Un tocco sul nome apre la scheda; un secondo tocco sulla stella, o dove non ce ne sono, rimette la scritta
function rlNome() {
  const s = app.querySelector('.rl-scena'), casa = s && s.parentElement, p = RL.stella && RL.punti.find(x => x.riga && x.riga.id === RL.stella);
  if (!s) return;
  casa.querySelectorAll('.rl-nome, .rl-filo').forEach(x => x.remove());
  casa.classList.toggle('rl-scelto', !!p);
  if (!p) return;
  const W = s.clientWidth, H = s.clientHeight, { alto, vuoto } = rlMisure(W, H), a = alto ? [p.x, H] : [vuoto - 6, H / 2], d = Math.hypot(a[0] - p.x, a[1] - p.y) || 1, o = p.g + (p.sigla ? 3 : 6);
  s.insertAdjacentHTML('beforeend', `<g class="rl-filo" stroke="#FFC94A" stroke-width="2" fill="none">${p.sigla ? `<g stroke="none">${rlSigla(p, '#FFC94A')}</g>` : `<circle cx="${p.x}" cy="${p.y}" r="${p.g + .5}" fill="#FFC94A" stroke="none"/>`}<circle cx="${p.x}" cy="${p.y}" r="${o}"/><path d="M${p.x + (a[0] - p.x) * o / d} ${p.y + (a[1] - p.y) * o / d}L${a[0]} ${a[1]}"/></g>`);
  casa.insertAdjacentHTML('beforeend', `<button class="rl-nome" title="Apri la scheda"><b>${esc(p.riga.nome)}&nbsp;<em>›</em></b><small>${esc(rlFrase(p.riga).testo)}</small></button>`);
  const b = casa.querySelector('.rl-nome');
  if (!alto) b.style.width = vuoto - 22 + 'px';
  b.onclick = () => apriScheda(p.riga.id);
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => { rlDipingi(); rlSpazioLettere(); });   // telefono girato, finestra cambiata: stelle e tocchi con le misure nuove

// ── I tocchi ──
// Con «1-6 mesi», «6-12 mesi» e «Oltre 12 mesi» l'elenco parte da chi è fermo da più tempo; con quelle della prossima azione da quella
// più vicina (tra le scadute, da quella ferma da più tempo); tolta la fascia torna l'ordine di prima (se nel frattempo non è stato cambiato a mano)
function rlOrdine() {
  const suo = ['mesi', 'anno', 'oltre'].includes(LS.fascia) ? 'fermi' : ['sette', 'trenta', 'dopo', 'scadute'].includes(LS.fascia) ? 'prossima' : null;
  if (suo && LS.ordinePrima == null && LS.ordine !== suo) { LS.ordinePrima = LS.ordine; LS.ordine = suo; }
  else if (!suo && LS.ordinePrima != null) { if (['fermi', 'prossima'].includes(LS.ordine)) LS.ordine = LS.ordinePrima; LS.ordinePrima = null; }
}
function rlScegliFascia(k) {
  LS.fascia = LS.fascia === k ? null : k;
  rlOrdine();
  LS.mostrate = BLOCCO;
  disegnaLista();
  const b = app.querySelector(`[data-rl-fascia="${k}"]`);
  if (b) b.focus({ preventScroll: true });
  // i nomi scelti si vedono subito sotto i tasti: qui la proposta e le due code lasciano il posto (`.rl-scelta`), e su uno schermo basso la pagina sale un poco
  const e = LS.fascia && document.getElementById('elenco'), giu = e ? e.getBoundingClientRect().top - window.innerHeight * .62 : 0;
  if (giu > 0) window.scrollBy(0, giu);
}
// Ultima azione o prossima azione: cambiano le orbite, i cinque tasti e la frase delle card. La fascia scelta si toglie (le due letture hanno fasce diverse)
async function rlScegliOrbite() {
  const v = await sceltaDa('Le orbite mostrano', [['ultima', "Giorni passati dall'ultima azione"], ['prossima', 'Giorni che mancano alla prossima azione']].map(([k, nome]) => ({ etichetta: (rlOrbite() === k ? '✓ ' : '') + nome, k })));
  if (!v || v.k === rlOrbite()) return;
  LS.fascia = null; rlOrdine();
  LS.orbite = v.k; LS.mostrate = BLOCCO;
  try { localStorage.setItem(CHIAVE_ORBITE, v.k); } catch (e) { /* vale finché l'app è aperta */ }
  disegnaLista();
}

// ── Le lettere ──
// Una striscia accanto all'elenco in ordine alfabetico, come nei Contatti del telefono: un tocco porta al primo nome con quella iniziale, e tenendo il dito giù si
// scorre da una all'altra. Resta in vista mentre si scorre. Solo le lettere che ci sono; con pochi nomi, con un altro ordine o scegliendo i nomi da scaricare non c'è.
const RL_LETTERE_DA = 20;
function rlLettere(trovati) {
  const s = app.querySelector('.rl-lettere');
  if (!s) return;
  RL.lettere = LS.ordine === 'az' && !LS.esporta && trovati.length > RL_LETTERE_DA ? MB21Lista.lettereElenco(trovati) : [];
  RL.quanti = trovati.length;
  rlSpazioLettere();
  const scritte = RL.lettere.map(x => `<button data-lettera="${x.lettera}">${x.lettera}</button>`).join('');
  if (RL.scritte === scritte && s.firstChild) return;   // l'elenco si ridisegna anche mentre il dito è sulla striscia: lei resta ferma
  RL.scritte = scritte; s.innerHTML = scritte;
  const sotto = y => { const q = s.getBoundingClientRect(), n = RL.lettere.length; return RL.lettere[Math.max(0, Math.min(n - 1, Math.floor((y - q.top) / q.height * n)))]; };
  let giu = null;   // la lettera sotto il dito
  const segui = ev => { const x = sotto(ev.clientY); if (!x || x.lettera === giu) return; giu = x.lettera; rlVaiLettera(giu); };
  const via = () => { giu = null; s.querySelectorAll('.qui').forEach(b => b.classList.remove('qui')); };
  s.onpointerdown = ev => { if (ev.button) return; ev.preventDefault(); try { s.setPointerCapture(ev.pointerId); } catch (e) { /* senza, vale il tocco */ } segui(ev); };
  s.onpointermove = ev => { if (giu) segui(ev); };
  s.onpointerup = s.onpointercancel = via;
  s.onclick = ev => { const b = ev.target.closest('[data-lettera]'); if (b && !ev.detail) { rlVaiLettera(b.dataset.lettera); via(); } };   // dalla tastiera
}
// La misura della striscia: quanto resta tra la testata e la barra in basso. Col telefono girato lo spazio non basta (meno di 8 px per lettera): allora non c'è
function rlSpazioLettere() {
  const s = app.querySelector('.rl-lettere'), n = (RL.lettere || []).length;
  if (!s) return;
  s.hidden = n < 2;
  s.style.setProperty('--n', n); s.style.setProperty('--su', rlTestata() + 'px');
  if (n > 1 && s.clientHeight < n * 8) s.hidden = true;
  s.closest('.rl-centro').classList.toggle('rl-az', !s.hidden);
}
// Quanto spazio prende in alto la parte che resta ferma (ricerca e filtri); sul computer niente
const rlTestata = () => { const t = app.querySelector('.ls-testa'); return t ? t.offsetHeight : 0; };
function rlVaiLettera(l) {
  const x = RL.lettere.find(y => y.lettera === l), s = app.querySelector('.rl-lettere');
  if (!x) return;
  if (x.posto + BLOCCO > LS.mostrate && LS.mostrate < RL.quanti) { LS.mostrate = RL.quanti; disegnaElenco(); }   // tutti in una volta: così si passa da una lettera all'altra senza ridisegnare
  s.querySelectorAll('button').forEach(b => b.classList.toggle('qui', b.dataset.lettera === l));
  const c = document.querySelectorAll('#elenco .cn')[x.posto];
  if (c) window.scrollBy(0, c.getBoundingClientRect().top - rlTestata() - 8);
}
function rlCollega() {
  const p = RL.proposta, vai = {
    scheda: () => apriScheda(p.riga.id),
    chiama: () => setTimeout(() => apriScheda(p.riga.id), 400),   // come in Oggi: parte la telefonata e intanto si apre la scheda, per segnare l'esito
    dopo: () => saltaProposta('riprendi|' + p.riga.id, false, rlRidisegna),
    ignora: () => saltaProposta('riprendi|' + p.riga.id, true, rlRidisegna),
    nuovo: () => scegliAggiungi(), orbite: rlScegliOrbite };
  app.querySelectorAll('[data-rl]').forEach(b => { b.onclick = () => vai[b.dataset.rl](); });
  app.querySelectorAll('[data-rl-fascia]').forEach(b => { b.onclick = () => rlScegliFascia(b.dataset.rlFascia); });
  const cielo = app.querySelector('.rl-scena');
  if (cielo) cielo.onclick = ev => { const q = cielo.getBoundingClientRect(), p = rlVicina(RL.punti, ev.clientX - q.left, ev.clientY - q.top, LS.fascia); RL.stella = p && p.riga.id !== RL.stella ? p.riga.id : null; rlNome(); };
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
