// MB21 · l'Agenda con la veste de «La rotta» (Ignazio 25/12/2026: «la grafica e i colori devono andare ad essere utilizzati anche in tutta l'app… una
// singola pagina per volta», poi «ok procedi» al disegno dell'Agenda). Nel Giorno la cometa attraversa la giornata: la cometa è adesso, le stelle sono gli
// impegni alla loro ora, al centro quanto manca al prossimo; sotto, una cosa sola in primo piano (di solito un incontro passato senza esito).
// Cambia la veste e il posto di alcune cose, non i dati: letture, fogli, esiti, trascinamenti e salvataggi sono quelli di pagina-agenda.js, che passa di qui
// con agRotta(). Sull'iPhone e sull'iPad in verticale le sezioni (Prossimi, Compiti, Abitudini, Feedback, Da chiudere, Tag) stanno in fondo a ogni vista come
// tessere, «Altro nell'Agenda»; «Oggi» e «Calendario» sono Giorno · Giorni · Settimana · Mese · Anno. Sul computer resta la barra a sinistra.
// Colori e caratteri: `.rt` e `.rt-ag` in index.html. Si carica dopo pagina-rotta.js e pagina-agenda.js: solo definizioni.

// Per tornare all'Agenda blu basta false.
const AGENDA_ROTTA = true;
function agRotta() { return AGENDA_ROTTA && giornoV5() && !largo(); }
// `ora` = dove si trova adesso la cometa (in ore), per farla partire dal mattino solo la prima volta; `voci` = gli impegni disegnati nel cielo
const RA = { ora: null, giro: 0, voci: [], proposta: null };

// ── Gli impegni del giorno, tutti insieme e in ordine d'ora: appuntamenti e telefonate, spazi, impegni ricevuti ──
// { t, f, ora, fine, titolo, fatto, conta, no, attr, sotto }: `attr` è quello che apre il foglio di sempre; `no` = ha risposto «Non posso»;
// `conta` = ha un esito, quindi entra in «fatti su» (uno spazio o un impegno ricevuto non si segna fatto)
function raVoci(eventi, opz) {
  const A = MB21Agenda, conf = new Set((typeof CONF !== 'undefined' && CONF.righe || []).map(c => c.id));
  const ore = x => { const [ora, fine] = A.orario(x).split('–'); return { ora: ora.replace(/^0/, ''), fine: fine || '' }; };
  const fino = o => (o.fine ? `fino alle ${o.fine.replace(/^0/, '')}` : '');
  const eventiV = eventi.map(e => {
    // un appuntamento detto al telefono («dalla coda»: esito della telefonata + data scelta): `completata` e `fine` sono della telefonata, non dell'incontro
    const coda = e.tipo_azione === 'Contatto' && !!e.data_scelta;
    const o = ore(coda ? { ...e, fine: null } : e), cat = (e.contatti && e.contatti.categoria) || e.categoria, chiuso = !!e.completata && !coda;
    const stato = chiuso ? e.esito || 'fatto' : e.confermato_il ? 'confermato 👍' : (e._persone || [e]).some(p => conf.has(p.id)) ? 'da confermare' : coda ? e.esito || '' : '';
    return { t: Date.parse(e.quando || e.inizio), f: o.fine ? Date.parse(e.fine) : null, ...o, titolo: A.riga(e, opz).titolo, fatto: chiuso, conta: !coda, attr: `data-evento="${esc(e.id)}"`, classe: classeCat(cat),
      extra: (e.tipo_azione === 'Contatto' && !chiuso ? segnoCoach(e.contatto_id, (e.contatti || {}).nome) : '') + (e.portatoNome ? `<small>${rigaPortato(e.portatoNome)}</small>` : ''), sotto: [fino(o), stato].filter(Boolean).join(' · ') };
  });
  const spazi = spaziDelGiorno(AG.giorno).map(s => { const o = MB21Spazi.orario(s), x = { ora: o.ora.replace(/^0/, ''), fine: o.fine }, t = Date.parse(s.inizio);
    return { t, f: t + (s.durata || 60) * 60000, ...x, titolo: MB21Spazi.titolo(s), attr: `data-spazio="${esc(s.id)}" style="--tinta:${coloreSpazio(s.tipo)}"`, spazio: true, extra: '', sotto: [fino(x), sottoSpazio(s)].join(' · ') }; });
  const ricevuti = ricevutiDelGiornoMB(AG.giorno).map(r => { const o = ore(r);
    return { t: Date.parse(r.inizio), f: r.fine ? Date.parse(r.fine) : null, ...o, titolo: r.titolo, no: r.risposta === 'non_ci_sono', ricevuto: true, attr: `data-ricevuto="${esc(A.chiaveRicevuto(r))}"`, extra: '',
      sotto: [fino(o), `da ${r.da_nome || '—'}`, r.risposta ? A.nomeRisposta(r.risposta) : 'nuovo'].filter(Boolean).join(' · ') }; });
  return [...eventiV, ...spazi, ...ricevuti].sort((x, y) => x.t - y.t);
}
function raImpegniHtml(voci) {
  if (!voci.length) return '<div class="ag-impegni vuota">Nessun impegno. Tocca <b>+</b> o apri la Timeline.</div>';
  return `<div class="ag-impegni">${voci.map(v => `<button class="ag-imp ra-imp${v.fatto ? ' fatta' : ''}${v.spazio ? ' sp-imp' : ''}${v.ricevuto ? ' ric-imp' : ''}${v.no ? ' noci' : ''}" ${v.attr}><b class="rt-num">${esc(v.ora)}</b><i class="${v.classe || ''}"></i><span>${esc(v.titolo)}${v.extra}<small>${esc(v.sotto)}</small></span>${v.fatto ? ic('fatto') : ''}</button>`).join('')}</div>`;
}

// ── Il cielo della giornata ──
const raOra = (ms, giorno) => { const A = MB21Agenda, p = A.partiRoma(new Date(ms).toISOString()); return A.inMinuti(p.ora) / 60 + 24 * A.giorniTra(giorno, p.giorno); };
// da che ora a che ora: 7–23, più largo se c'è un impegno prima o dopo
function raFascia(voci, giorno) {
  const o = voci.map(v => raOra(v.t, giorno));
  return { da: Math.max(0, Math.min(7, ...o.map(Math.floor))), a: Math.min(24, Math.max(23, ...o.map(Math.ceil))) };
}
const raDurata = min => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`);
// La scritta al centro: { sopra, grande, sotto, v } (v = l'impegno che apre il tocco). Con lo stesso ordine dei casi: oggi in corso, oggi il prossimo, finiti; un altro giorno
function raCentro(voci, giorno, oggi, adesso) {
  const si = voci.filter(v => !v.no), mie = si.filter(v => v.conta), fatti = mie.filter(v => v.fatto).length;
  if (!si.length) return { sopra: giorno === oggi ? 'Oggi' : 'Questo giorno', grande: giorno < oggi ? 'Nessuno' : 'Libero', sotto: giorno < oggi ? 'nessun impegno segnato' : 'nessun impegno in agenda' };
  if (giorno === oggi) {
    const poi = si.find(v => !v.fatto && v.t > adesso), ora = si.filter(v => !v.fatto && v.t <= adesso && v.f && v.f > adesso).pop();
    if (ora) return { sopra: 'Adesso, ancora', grande: raDurata(Math.max(1, Math.ceil((ora.f - adesso) / 60000))), sotto: ora.titolo, v: ora };
    if (poi) return { sopra: 'Il prossimo è tra', grande: raDurata(Math.max(1, Math.ceil((poi.t - adesso) / 60000))), sotto: poi.titolo, v: poi };
    if (!mie.length) return { sopra: 'Per oggi', grande: 'Finito', sotto: 'non ci sono altri impegni' };
    return { sopra: 'Impegni fatti oggi', grande: `${fatti} su ${mie.length}`, sotto: fatti === mie.length ? 'fatti tutti' : 'per oggi non ce ne sono altri' };
  }
  if (giorno < oggi) return mie.length ? { sopra: 'Impegni fatti', grande: `${fatti} su ${mie.length}`, sotto: fatti === mie.length ? 'fatti tutti' : 'in questo giorno' } : { sopra: 'Impegni', grande: String(si.length), sotto: 'in questo giorno' };
  return { sopra: si.length === 1 ? 'Un impegno alle' : `${si.length} impegni, il primo alle`, grande: si[0].ora, sotto: si[0].titolo, v: si[0] };
}
// L'arco del giorno. `ora` = dove sta la cometa (null = un altro giorno: solo la strada e le stelle). Fatto = cerchietto con la spunta; da fare = stella, la
// più grande è il prossimo; passato senza esito = cerchietto vuoto. Le ore scritte non si sovrappongono: prima il prossimo, poi le altre finché c'è posto.
function raScena(voci, giorno, ora, W, H, adesso) {
  const largo = W > 500, { da, a } = raFascia(voci, giorno), z = x => x.toFixed(1);
  const rx = W / 2 - (largo ? 70 : 34), giu = H - (largo ? 46 : 38), ry = H - (largo ? 100 : 86);
  const P = h => { const q = Math.PI * (1 - (Math.max(da, Math.min(a, h)) - da) / (a - da)); return [W / 2 + Math.cos(q) * rx, giu - Math.sin(q) * ry]; };
  let seme = 11, u = '';
  const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (largo ? 90 : 46); i++) u += `<circle cx="${z(caso() * W)}" cy="${z(caso() * H * .9)}" r="${(.5 + caso() * 1.1).toFixed(2)}" fill="#fff" opacity="${(.15 + caso() * .45).toFixed(2)}"/>`;
  const strada = [];
  for (let h = ora == null ? da : Math.max(da, ora); h <= a + .01; h += .1) strada.push(P(h).map(z).join());
  u += `<path d="M${largo ? 20 : 8} ${giu}H${W - (largo ? 20 : 8)}" stroke="#2C3870" stroke-width="1.5"/>${strada.length > 1 ? `<polyline points="${strada.join(' ')}" fill="none" stroke="#6F80CC" stroke-width="2.5" stroke-dasharray="1 9" stroke-linecap="round"/>` : ''}`;
  const mezzo = largo ? 150 : 88;
  const presi = [[W / 2 - mezzo, giu - (largo ? 130 : 100), W / 2 + mezzo, giu], [W * .255, giu - 44, W * .745, giu], ...[da, a].map(h => [P(h)[0] - 10, giu + 6, P(h)[0] + 10, giu + 22])], libero = b => !presi.some(p => b[0] < p[2] && b[2] > p[0] && b[1] < p[3] && b[3] > p[1]);
  const w = largo ? 15 : 12;
  let testa = '', cometa = null;
  if (ora != null) {
    const fin = Math.max(da + .05, Math.min(a, ora)), N = 100, su = [], sotto = [];
    for (let i = 0; i <= N; i++) {
      const h = da + (fin - da) * i / N, p = P(h), q = P(h + .01), p0 = P(h - .01), dx = q[0] - p0[0], dy = q[1] - p0[1], n = Math.hypot(dx, dy) || 1, e = w * (i / N) ** 1.4;
      su.push([p[0] - dy / n * e, p[1] + dx / n * e]); sotto.unshift([p[0] + dy / n * e, p[1] - dx / n * e]);
    }
    for (let i = 0; i <= N; i += 4) { const p = P(da + (fin - da) * i / N), e = w * (i / N) ** 1.4; presi.push([p[0] - e, p[1] - e, p[0] + e, p[1] + e]); }   // le scritte non vanno sulla scia
    const c = P(fin), o = P(da);
    u += `<defs><linearGradient id="ra-scia" gradientUnits="userSpaceOnUse" x1="${z(o[0])}" y1="${z(o[1])}" x2="${z(c[0] === o[0] ? c[0] + 1 : c[0])}" y2="${z(c[1])}"><stop stop-color="#FFC94A" stop-opacity=".05"/><stop offset="1" stop-color="#FFC94A"/></linearGradient>
      <radialGradient id="ra-alone"><stop stop-color="#FFC94A" stop-opacity=".5"/><stop offset="1" stop-color="#FFC94A" stop-opacity="0"/></radialGradient></defs>
      <circle cx="${z(c[0])}" cy="${z(c[1])}" r="${w * 3.4}" fill="url(#ra-alone)"/><polygon points="${su.concat(sotto).map(p => p.map(z).join()).join(' ')}" fill="url(#ra-scia)"/>`;
    testa = `<circle cx="${z(c[0])}" cy="${z(c[1])}" r="${w + 1}" fill="#FFC94A"/>`;
    presi.push([c[0] - w, c[1] - w, c[0] + w, c[1] + w]);
    cometa = c;
  }
  const si = voci.filter(v => !v.no), prossimo = ora == null ? null : si.find(v => !v.fatto && v.t > adesso);
  const punti = si.map(v => { const p = P(raOra(v.t, giorno)), primo = v === prossimo, passato = !v.fatto && ora != null && v.t <= adesso;
    return { v, p, primo, passato, r: v.fatto || passato ? 9 : primo ? (largo ? 26 : 22) : (largo ? 17 : 14) }; });
  let segni = '', scritte = '';
  punti.forEach(({ p, r }) => presi.push([p[0] - r * .7, p[1] - r * .7, p[0] + r * .7, p[1] + r * .7]));
  if (cometa) {   // «adesso» sopra la cometa; se lì c'è una stella, dove c'è posto
    const [x, y] = cometa, t = [[x, y - w - 10], [x - w - 32, y + 5], [x + w + 32, y + 5], [x, y - w - 30], [x + 14, y - w - 22], [x + 24, y - w - 34], [x, y + w + 20]].map(q => [Math.max(28, Math.min(W - 28, q[0])), q[1]])
      .find(q => q[1] > 14 && libero([q[0] - 25, q[1] - 13, q[0] + 25, q[1] + 4]));
    if (t) { presi.push([t[0] - 27, t[1] - 14, t[0] + 27, t[1] + 5]); scritte += `<text x="${z(t[0])}" y="${z(t[1])}" fill="#FFC94A" text-anchor="middle" font-size="14" font-weight="700">adesso</text>`; }
  }
  for (const { v, p, primo, passato, r } of [...punti].sort((x, y) => x.primo - y.primo)) {
    if (v.fatto || passato) segni += `<circle cx="${z(p[0])}" cy="${z(p[1])}" r="9" fill="#16204B" stroke="${passato && !v.fatto ? '#8391D4' : '#fff'}" stroke-width="2.5"/>${v.fatto ? `<path d="M${z(p[0] - 3.8)} ${z(p[1])}l2.7 2.9 4.8-5.4" fill="none" stroke="#fff" stroke-width="2"/>` : ''}`;
    else {
      let q = '';
      for (let j = 0; j < 8; j++) { const g = j * Math.PI / 4 - Math.PI / 2, e = j % 2 ? r * .3 : r; q += `${z(p[0] + Math.cos(g) * e)},${z(p[1] + Math.sin(g) * e)} `; }
      segni += `<polygon points="${q}" fill="${primo ? '#fff' : '#DCE3FF'}"/>`;
    }
  }
  for (const { v, p, primo, r } of [...punti].sort((x, y) => y.primo - x.primo)) {
    const dim = primo ? 16 : 14, l = v.ora.length * dim * .56, sx = p[0] < W / 2, fuori = r * .8 + 5;
    // fuori dall'arco; se lì esce dal bordo o c'è già qualcosa, sopra o dentro
    const posti = [[sx ? p[0] - fuori - l : p[0] + fuori, p[1] - (primo ? 7 : 1)], [sx ? p[0] - fuori - l - 6 : p[0] + fuori + 6, p[1] - 9], [p[0] - l / 2, p[1] - r - 6], [sx ? p[0] - r - l * .7 : p[0] + r - l * .3, p[1] - r - 4], [sx ? p[0] + fuori : p[0] - fuori - l, p[1] + 5], [Math.max(4, Math.min(W - l - 4, p[0] - l / 2)), p[1] + r + 14]];
    const q = posti.find(([x, y]) => x > 3 && x + l < W - 3 && y > dim && libero([x - 2, y - dim, x + l + 2, y + 4]));
    if (!q) continue;
    presi.push([q[0] - 2, q[1] - dim, q[0] + l + 2, q[1] + 4]);
    scritte += `<text x="${z(q[0])}" y="${z(q[1])}" fill="${v.fatto ? '#C6CFF3' : '#fff'}" font-size="${dim}" font-weight="700">${esc(v.ora)}</text>`;
  }
  return u + testa + segni + scritte + [da, a].map(h => `<text x="${z(P(h)[0])}" y="${giu + 19}" fill="#B4BEE4" text-anchor="middle" font-size="13">${h}</text>`).join('');
}
const raCentroHtml = c => { const dentro = `<small>${esc(c.sopra)}</small><b class="rt-num">${esc(c.grande)}</b><span>${esc(c.sotto)}</span>`;
  return c.v ? `<button data-ra-apri aria-label="${esc(`${c.sopra} ${c.grande}: ${c.sotto}`)}">${dentro}</button>` : `<div>${dentro}</div>`; };
function raDipingi(ora) {
  const s = app.querySelector('.ra-scena');
  if (!s) return;
  const W = s.clientWidth || 390, H = s.clientHeight || 262;
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = raScena(RA.voci, AG.giorno, ora, W, H, Date.now());
}
const raAdesso = () => (AG.giorno === MB21Coda.oggiRoma() ? raOra(Date.now(), AG.giorno) : null);
// La prima volta la cometa sale dal mattino fino ad adesso, in poco più di mezzo secondo; con «Riduci movimento», e tutte le altre volte, ci sta subito
function raMuovi() {
  const a = raAdesso(), giro = ++RA.giro;
  const fermo = a == null || RA.ora != null || typeof requestAnimationFrame !== 'function' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (a != null) RA.ora = a;
  if (fermo) return raDipingi(a);
  const da = raFascia(RA.voci, AG.giorno).da;
  let inizio = null;
  const passo = t => {
    if (giro !== RA.giro) return;
    if (inizio == null) inizio = t;
    const x = Math.min(1, (t - inizio) / 650);
    raDipingi(da + (a - da) * (1 - (1 - x) ** 3));
    if (x < 1) requestAnimationFrame(passo);
  };
  raDipingi(da);
  requestAnimationFrame(passo);
}
// Ogni minuto si aggiornano la cometa e «quanto manca», senza rifare la pagina
function raMinuto() {
  if (typeof ST === 'undefined' || ST.tab !== 'agenda' || AG.vista !== 'giorno') return;
  const posto = app.querySelector('.ra-centro');
  if (!posto || raAdesso() == null) return;
  posto.innerHTML = raCentroHtml(raCentro(RA.voci, AG.giorno, MB21Coda.oggiRoma(), Date.now()));
  raCollega();
  raDipingi(raAdesso());
}
if (typeof setInterval === 'function') setInterval(raMinuto, 60000);
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => { if (typeof AG !== 'undefined' && AG.giorno) raDipingi(raAdesso()); });

// ── «La cosa che conta adesso» (solo oggi) ──
// Prima un incontro finito senza esito (il più recente), poi un impegno di oggi da confermare, poi domani se oggi è finito, poi un appuntamento se oggi è libero.
// `chiudere`: gli incontri finiti senza esito. Rende { chiave, titolo, perche, si: { testo, go }, a } o null. «Più tardi»: la stessa memoria di Oggi (pagina-rotta.js).
function raProposta(voci, chiudere, oggi, adesso, via) {
  const A = MB21Agenda, tutti = vediTutti(), opz = { mioId: tutti ? null : visto().id, admin: eAdmin() };
  const a = chiudere.find(x => !via.includes('chiudere|' + x.id));
  if (a) {
    const nomi = (a._persone || [a]).map(x => x.contatti && x.contatti.nome).filter(Boolean), tipo = A.riga(a, opz).titolo.split(' · ')[0], quando = quandoChiudereV5(a, oggi).replace(/ (\S+)$/, ' alle $1').replace(/^(\d)/, 'il $1');
    return { chiave: 'chiudere|' + a.id, titolo: `Com'è andata${nomi.length ? ' con ' + elencoVoci(nomi) : ''}?`, perche: `${tipo}, ${quando}: manca solo l'esito.`, si: { testo: 'Segna l\'esito', go: 'chiudere' }, a };
  }
  if (tutti) return null;
  const conf = new Set((typeof CONF !== 'undefined' && CONF.righe || []).map(c => c.id));
  const c = (AG.azioni || []).filter(x => conf.has(x.id) && Date.parse(x.quando || x.data_scelta || x.inizio) > adesso && A.partiRoma(x.quando || x.data_scelta || x.inizio).giorno === oggi && !via.includes('conferma|' + x.id))
    .sort((x, y) => (x.inizio < y.inizio ? -1 : 1))[0];
  if (c) return { chiave: 'conferma|' + c.id, titolo: `Confermare con ${(c.contatti && c.contatti.nome) || 'la persona di oggi'}`, perche: `L'appuntamento è alle ${A.partiRoma(c.data_scelta && c.tipo_azione === 'Contatto' ? c.data_scelta : c.inizio).ora} e manca ancora la conferma.`, si: { testo: 'Vai alla conferma', go: 'conferma' } };
  const si = voci.filter(v => !v.no);
  if (si.some(v => !v.fatto && (v.f || v.t) > adesso)) return null;   // il prossimo è già scritto grande nel cielo
  if (si.length) return via.includes('domani') ? null : { chiave: 'domani', titolo: 'Dare un\'occhiata a domani', perche: 'Gli impegni di oggi sono finiti: così domani si parte già pronti.', si: { testo: 'Vedi domani', go: 'domani' } };
  return via.includes('fissa') ? null : { chiave: 'fissa', titolo: 'Fissare un appuntamento', perche: 'Oggi l\'agenda è libera: un incontro nasce da un nome e da un\'ora.', si: { testo: 'Scegli', go: 'fissa' } };
}
const raPropostaHtml = p => (!p ? '' : `<div class="rt-azione"><small>La cosa che conta adesso</small><h2>${esc(p.titolo)}</h2><p>${esc(p.perche)}</p>
    <div class="rt-tasti"><button class="rt-si" data-ra="${p.si.go}">${esc(p.si.testo)}</button><button data-ra="dopo" title="Torna fra 2 ore">Più tardi</button></div></div>`);

// ── Il Giorno ──
const MAX_CHIUDERE_ROTTA = 3;
function giornoRottaHtml(eventi, opz, oggi) {
  const A = MB21Agenda, adesso = Date.now(), iso = new Date(adesso).toISOString(), e0 = AG.giorno === oggi;
  // un incontro ancora in corso (con l'ora di fine) non è «da chiudere»: resta tra gli impegni
  const chiudere = daChiudereV5(oggi).filter(a => !(a.fine && a.fine > iso));
  const voci = RA.voci = raVoci(eventi, opz), gia = new Set(chiudere.flatMap(a => (a._persone || [a]).map(x => x.id)));
  const elenco = raVoci(A.programmaDelGiorno({ azioni: AG.azioni, giorno: AG.giorno, fuori: gia, opz }).eventi, opz);
  const p = RA.proposta = e0 ? raProposta(voci, chiudere, oggi, adesso, saltateAdesso()) : null;
  const modo = modoProgramma(), quanti = elenco.length;
  const programma = gruppoV5('programma', '', 'In programma', quanti, modo === 'timeline' ? `<div class="a5-crono">${grigliaGiorno(eventi, opz)}</div>` : raImpegniHtml(elenco), interruttoreProgramma(modo));
  const altri = chiudere.filter(a => !(p && p.a === a));
  const rigaChiudere = a => `<button class="ag-imp" data-chiudere="${esc(a.id)}"><i class="${classeCat((a.contatti && a.contatti.categoria) || a.categoria)}"></i><span>${esc(A.riga(a, opz).titolo)}<small>${esc(quandoChiudereV5(a, oggi))}</small></span><em>›</em></button>`;
  const tanti = (AG.passati || []).length >= LIMITE_SENZA_ESITO ? '+' : '';
  const daChiudere = !altri.length ? '' : gruppoV5('chiudere', '', altri.length < chiudere.length ? 'Altri da chiudere' : 'Da chiudere', altri.length + tanti, altri.slice(0, MAX_CHIUDERE_ROTTA).map(rigaChiudere).join('')
    + (altri.length > MAX_CHIUDERE_ROTTA ? `<button class="link ra-tutti" data-wd-sezione="chiudere">Vedi tutti ›</button>` : ''));
  const mie = voci.filter(v => v.conta), fatti = mie.filter(v => v.fatto).length;
  RA.conto = mie.length ? `${fatti} ${fatti === 1 ? 'fatto' : 'fatti'} su ${mie.length}` : '';
  return `<div class="ra-giorno"><div class="ra-a"><div class="rt-cielo ra-cielo"><svg class="ra-scena" aria-hidden="true"></svg><div class="ra-centro">${raCentroHtml(raCentro(voci, AG.giorno, oggi, adesso))}</div></div>${programma}</div>
    <div class="ra-b">${raPropostaHtml(p)}${richiamiAgenda(oggi)}${compleanniHtml(oggi)}${senzaOraGiornoHtml()}${compitiV5(oggi)}${daChiudere}${daSeguireV5(oggi)}</div></div>`;
}
function raCollega() {
  const A = MB21Agenda, vai = {
    chiudere: () => { const e = RA.proposta.a; foglioEvento(A.eventiDelGiorno([e], A.partiRoma(e.inizio).giorno)[0] || e); },   // lo stesso foglio di «Da chiudere»
    conferma: () => { ST.tab = 'oggi'; ST.vaiA = 'oggi'; mostraTab(); },   // le conferme si danno in «Chi sento oggi?»
    domani: () => { AG.aperta = null; AG.portato = null; apriAgenda(A.spostaGiorno(AG.giorno, 1)); },
    fissa: () => foglioAggiungi(),
    dopo: () => saltaProposta(RA.proposta.chiave, false, disegnaAgenda) };
  app.querySelectorAll('[data-ra]').forEach(b => { b.onclick = () => { if (RA.proposta) vai[b.dataset.ra](); }; });
  const c = app.querySelector('[data-ra-apri]');
  if (c) c.onclick = () => {
    const v = raCentro(RA.voci, AG.giorno, MB21Coda.oggiRoma(), Date.now()).v, id = v && /^data-(evento|spazio|ricevuto)="([^"]*)"/.exec(v.attr);
    if (!id) return;
    if (id[1] === 'spazio') return foglioSpazio(id[2]);
    if (id[1] === 'ricevuto') { const r = ricevutiDelGiornoMB(AG.giorno).find(x => esc(A.chiaveRicevuto(x)) === id[2]); return r && foglioRicevuto(r); }
    const e = A.incontri(A.eventiDelGiorno(AG.azioni, AG.giorno)).find(x => esc(x.id) === id[2]);
    if (e) { AG.aperta = e.id; foglioEvento(e); }
  };
}
// La riga «Chi sento oggi?» (o «N in coda» in un giorno che viene): stessi tasti di prima, larga come la pagina
function raRichiami(voci) {
  const e = typeof elencoDiOggi === 'function' && ST.risultato && ST.oggi === MB21Coda.oggiRoma() ? elencoDiOggi() : null;
  return `<div class="ag-rich">${voci.map(([id, , icona]) => (id === 'ag-in-coda'
    ? `<button id="${id}">${ic(icona)}<span><strong>In coda</strong><small>tornano da sentire quel giorno</small></span><b class="rt-num">${AG.telefonate.inCoda.length}</b><em>›</em></button>`
    : `<button id="${id}">${ic(icona)}<span><strong>Chi sento oggi?</strong>${e ? `<small>${e.fatti} ${e.fatti === 1 ? 'fatto' : 'fatti'} su ${e.totale}</small>` : ''}</span>${e ? `<b class="rt-num">${e.totale - e.fatti}</b>` : ''}<em>›</em></button>`)).join('')}</div>`;
}

// ── «Altro nell'Agenda»: le sezioni come tessere (iPhone, iPad in verticale), con il loro numero ──
function raAltro() {
  const sotto = { prossimi: 'i prossimi 7 giorni', compiti: 'da fare', abitudini: 'da fare oggi', feedback: 'da scrivere', chiudere: 'senza esito', tag: 'cerca per tema' };
  const vuoto = { compiti: 'niente da fare', abitudini: 'giorno per giorno', feedback: 'per migliorare', chiudere: 'tutto a posto' };
  const voci = vociSezioni().filter(([k]) => sotto[k]);
  return `<section class="ra-altro"><h3>Altro nell'Agenda</h3><div>${voci.map(([k, nome, icona, n]) =>
    `<button data-wd-sezione="${k}"${k === AG.vista ? ' class="scelta" aria-current="true"' : ''}>${ic(icona)}${n ? `<b class="rt-num">${n}</b>` : ''}<strong>${esc(k === 'prossimi' ? 'Prossimi' : nome)}</strong><small>${n ? sotto[k] : vuoto[k] || sotto[k]}</small></button>`).join('')}</div></section>`;
}
