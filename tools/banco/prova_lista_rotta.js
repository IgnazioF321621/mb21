// Prova della Lista Nomi con la veste de «La rotta» (Ignazio 25/12/2026, pagina-lista-rotta.js): le fasce di tempo, «Da riprendere adesso», il cielo. Dati inventati.
// Uso: node tools/banco/prova_lista_rotta.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const LR = leggi('pagina-lista-rotta.js'), PL = leggi('pagina-lista.js'), IDX = leggi('index.html');
let ok = 0;
let coda = Promise.resolve();   // una dopo l'altra, anche quelle che aspettano una scelta
const prova = (nome, fn) => { coda = coda.then(fn).then(() => { ok++; console.log('OK  ' + nome); }); };
const OGGI = '2026-12-25', fa = g => new Date(Date.parse(OGGI + 'T12:00:00Z') - g * 864e5).toISOString();
const r = (id, g, x) => ({ id, user_id: 'io', nome: 'Persona ' + id, categoria: 'Prospect', telefono: '+39333000', ultima_il: g == null ? null : fa(g), ultimo_tipo: 'Contatto', ultima_modalita: 'Telefonata', ultima_fase: 'Richiamare', ...x });

prova('le fasce seguono le parole della card: «Fermo da 6 mesi» in 1-6 mesi, «Fermo da 7 mesi» in 6-12 mesi, «Fermo da 1 anno» in Oltre 12 mesi', () => {
  const f = g => [L.fasciaDi(r('a', g), OGGI), L.fraseCard(r('a', g), OGGI).testo.split(' · ')[0]];
  assert.equal(L.fasciaDi(r('a', null), OGGI), 'mai');
  assert.deepEqual([f(-4)[0], f(0)[0], f(29)[0]], ['vicini', 'vicini', 'vicini']);
  assert.deepEqual(f(30), ['mesi', 'Fermo da 1 mese']); assert.deepEqual(f(209), ['mesi', 'Fermo da 6 mesi']);
  assert.deepEqual(f(210), ['anno', 'Fermo da 7 mesi']); assert.deepEqual(f(364), ['anno', 'Fermo da 12 mesi']); assert.deepEqual(f(365), ['oltre', 'Fermo da 1 anno']);
});
prova('i conti dei tasti sono quelli dell\'elenco, con ogni filtro; la somma fa il totale', () => {
  const righe = [null, -3, 0, 12, 29, 30, 100, 209, 210, 300, 364, 365, 400, 900].flatMap((g, i) => ['Prospect', 'Cliente', 'Archiviato', null].map(c => r(`${i}${c}`, g, { categoria: c }))).concat(r('altro', 3, { user_id: 'due' }));
  for (const filtro of ['lista', 'prospect', 'clienti', 'archiviati', 'senza', 'partner']) {
    const c = L.contaFasce(righe, { filtro, utenteId: 'io', oggi: OGGI });
    assert.equal(c.vicini + c.mesi + c.anno + c.oltre + c.mai, c.totale);
    assert.equal(c.totale + c.archiviati, L.contaFiltri(righe, { utenteId: 'io' })[filtro]); assert.equal(c.archiviati, ['lista', 'archiviati'].includes(filtro) ? 14 : 0);   // gli archiviati fuori dal cielo e dalle fasce
    for (const fascia of ['vicini', 'mesi', 'anno', 'oltre', 'mai']) assert.deepEqual(L.filtraContatti(righe, { filtro, utenteId: 'io', oggi: OGGI, fascia }).map(x => x.id).sort(), c.nomi[fascia].map(x => x.id).sort());
    assert.equal(c.nomi.mesi.length, c.mesi); for (const k of ['vicini', 'mesi', 'anno', 'oltre']) c.nomi[k].forEach((x, i, v) => assert.ok(!i || v[i - 1].ultima_il <= x.ultima_il));   // dal più lontano nel tempo
  }
  assert.equal(L.contaFasce(righe, { utenteId: 'io', oggi: OGGI }).futuri, 3);
});
prova('«Da riprendere adesso»: prima chi ha visto un Piano, mai dopo un no, mai senza numero, già in programma o messo da parte', () => {
  const chi = (righe, via) => { const x = L.daRiprendere(righe, { utenteId: 'io', oggi: OGGI, via }); return x && [x.riga.id, x.perche]; };
  const pm = r('pm', 65, { ultimo_tipo: 'Piano Marketing', ultima_fase: 'Dare Seguito' }), ri = r('ri', 40), rc = r('rc', 35, { ultima_fase: 'Riconnessione' });
  assert.deepEqual(chi([rc, ri, pm]), ['pm', 'Piano Marketing 2 mesi fa, poi più niente.']);
  assert.deepEqual(chi([rc, ri, pm], ['pm']), ['ri', 'Era da richiamare: l\'ultimo contatto è di 1 mese fa.']);
  assert.equal(chi([rc, ri, pm], ['pm', 'ri'])[0], 'rc'); assert.equal(chi([r('v', 300), ri])[0], 'ri');   // il più recente
  assert.match(chi([r('v', 400)])[1], /di 1 anno fa/);
  for (const x of [{ ultima_fase: 'No Interesse' }, { ultima_fase: 'No BuonFine' }, { ultima_fase: 'No Risposta' }, { ultima_fase: null }, { telefono: null }, { telefono: '333' }, { categoria: 'Cliente' }, { categoria: 'Archiviato' }, { user_id: 'due' }, { rientro_il: '2027-01-10' }, { ultima_fase: 'Dare Seguito' }]) assert.equal(chi([r('x', 60, x)]), null, JSON.stringify(x));
  for (const g of [null, -5, 5, 29, 731]) assert.equal(chi([r('x', g)]), null);
  assert.equal(chi([]), null);
});

function mondo(x = {}) {
  const ctx = { console, document: { getElementById: () => null }, Math, Number, String, Object, Array, Set, MB21Lista: L, MB21Coda: { oggiRoma: () => OGGI }, OGGI_V5: true, BLOCCO: 40, ST: { tab: 'lista', catalogo: null }, LS: { righe: [], filtro: 'lista', ordine: 'az', testo: '', fascia: null, ordinePrima: null },
    vediTutti: () => false, visto: () => ({ id: 'io' }), iniziali: n => String(n).slice(0, 2).toUpperCase(), eAdmin: () => false, utentiLista: () => 'io', codiciQui: () => null, codaCompleta: () => [], saltateAdesso: () => [], aspettoAdesso: () => 'scuro', chipPartnerSelect: () => '', versione: () => '', ic: n => `[${n}]`,
    testataV5: o => o.sinistra + o.titolo + o.comandi, numeroDaChiamare: t => (t && t.startsWith('+') ? t : null), soloGuardo: () => { throw new Error('soloGuardo mostra un messaggio: non si chiama mentre si disegna'); },
    esc: s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), app: { querySelector: () => null, querySelectorAll: () => [] }, disegnata: 0, ...x };
  ctx.disegnaLista = () => { ctx.disegnata++; };
  vm.createContext(ctx); vm.runInContext(LR + ';this.RL = RL;', ctx);
  ctx.pagina = () => ctx.rlPagina(L.contaFiltri(ctx.LS.righe, { utenteId: 'io' }));
  return ctx;
}
prova('la pagina: gli stessi agganci di prima, testi protetti, i conti a parole', () => {
  const m = mondo(); m.LS.righe = [r('a', 40, { nome: 'Nora <b>' }), r('b', 3), r('c', null), r('d', -2)];
  const h = m.pagina();
  for (const id of ['v5-indietro', 'nuovo', 'cerca', 'svuota', 'altri', 'elenco', 'fondo']) assert.equal(h.split(`id="${id}"`).length, 2, id);
  for (const k of ['lista', 'prospect', 'partner', 'clienti', 'ex', 'unlinked', 'archiviati']) assert.equal(h.split(`data-filtro="${k}"`).length, 2, k);
  assert.match(h, /Nora &lt;b&gt;/); assert.doesNotMatch(h, /Nora <b>|undefined|NaN/); assert.match(h, /o già in programma, su 4 nomi/);
  m.LS.testo = 'x'; assert.match(m.pagina(), /class="rl-su" hidden/); m.LS.testo = ''; m.LS.esporta = {}; assert.match(m.pagina(), /class="rl-su" hidden/);
});
prova('senza nomi: il primo passo, niente cielo né tasti; con un filtro vuoto la fascia si toglie; con «Tutti» i partner nessuna proposta', () => {
  const m = mondo(), h = m.pagina(); assert.match(h, /Un nome nella Lista/); assert.doesNotMatch(h, /rl-scena|data-rl-fascia/);
  m.LS.righe = [r('a', 40)]; m.LS.filtro = 'clienti'; m.LS.fascia = 'oltre'; assert.doesNotMatch(m.pagina(), /Un nome nella Lista|rl-riprendi/); assert.equal(m.LS.fascia, null);
  const t = mondo({ vediTutti: () => true }); assert.doesNotMatch(t.pagina(), /Un nome nella Lista/); t.LS.righe = [r('a', 40)]; assert.doesNotMatch(t.pagina(), /rl-riprendi/);
});
prova('la fascia: un tocco la mette, il secondo la toglie; l\'ordine torna com\'era, tranne se scelto a mano', () => {
  const m = mondo(); m.LS.ordine = 'nuovi';
  m.rlScegliFascia('oltre'); assert.deepEqual([m.LS.fascia, m.LS.ordine], ['oltre', 'fermi']);
  m.rlScegliFascia('mesi'); assert.deepEqual([m.LS.fascia, m.LS.ordine], ['mesi', 'fermi']);
  m.rlScegliFascia('mesi'); assert.deepEqual([m.LS.fascia, m.LS.ordine], [null, 'nuovi']);
  m.rlScegliFascia('oltre'); m.LS.ordine = 'az'; m.LS.ordinePrima = null; m.rlScegliFascia('oltre'); assert.equal(m.LS.ordine, 'az');
  const v = mondo(); v.LS.righe = [r('a', 400)]; v.LS.ordine = 'az'; v.rlScegliFascia('oltre'); v.LS.filtro = 'clienti'; v.pagina(); assert.deepEqual([v.LS.fascia, v.LS.ordine], [null, 'az']);   // filtro vuoto: via la fascia e il suo ordine
  assert.equal(m.disegnata, 5); assert.match(PL, /LS\.ordine = v\.k; LS\.ordinePrima = null;/); assert.match(PL, /fascia: LS\.testo\.trim\(\) \? null : LS\.fascia/);
});
prova('il cielo: mai NaN, dentro i bordi, al massimo 400 stelle, almeno una per fascia non vuota, gialle solo quelle scelte', () => {
  const m = mondo();
  for (const [w, h] of [[320, 156], [390, 156], [358, 172], [728, 230], [340, 330], [420, 330]]) for (const f of [null, 'vicini', 'mesi', 'anno', 'oltre', 'mai']) for (const c of [{ totale: 1, vicini: 1, mesi: 0, anno: 0, oltre: 0, mai: 0 }, { totale: 9000, vicini: 1, mesi: 999, anno: 1000, oltre: 2000, mai: 5000 }]) {
    const s = m.rlScena(c, f, w, h), stelle = [...s.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="[\d.]+" fill="(#\w+)" opacity/g)];
    assert.doesNotMatch(s, /NaN|undefined|Infinity/); assert.ok(stelle.length >= 1 && stelle.length <= 402, stelle.length);
    for (const x of stelle) assert.ok(+x[1] > 0 && +x[1] < w && +x[2] > 0 && +x[2] < h);
    assert.equal(stelle.some(x => x[3] === '#FFC94A'), !!f && c[f] > 0);
  }
});
prova('ogni stella è una persona, con le iniziali finché ci stanno: la più vicina è quella ferma da più tempo; il tocco prende la più vicina al dito, entro 40 px', () => {
  const m = mondo(); m.LS.righe = Array.from({ length: 300 }, (_, i) => r('p' + i, i % 5 === 4 ? null : i * 2, { nome: 'Persona ' + i }));
  m.pagina(); const P = m.rlPunti(m.RL.conti, 390, 172), cx = 164 + (390 - 164) * .53, d = p => Math.hypot(p.x - cx, (p.y - 86) / .8);
  assert.ok(P.length > 230, P.length); assert.equal(new Set(P.map(p => p.riga.id)).size, P.length);
  const cerchi = P.filter(p => p.sigla); assert.ok(cerchi.length >= 25, cerchi.length); for (const a of cerchi) for (const b of P) assert.ok(a === b || Math.hypot(a.x - b.x, a.y - b.y) > a.g + b.g);   // niente sopra le iniziali
  for (const f of ['mai', 'oltre', 'anno', 'mesi', 'vicini']) assert.ok(cerchi.some(p => p.f === f && p.riga === m.RL.conti.nomi[f][0]), f);
  const soli = m.rlPunti(m.RL.conti, 390, 172, 'vicini').filter(p => p.sigla); assert.ok(soli.length >= 10, soli.length + ' ' + m.RL.conti.vicini); assert.ok( soli.every(p => p.f === 'vicini'));
  for (const p of P) assert.equal(p.f, L.fasciaDi(p.riga, OGGI));
  for (const v of [P.filter(p => p.f === 'mesi' && p.sigla), P.filter(p => p.f === 'mesi' && !p.sigla)]) v.forEach((p, i) => assert.ok(!i || (d(v[i - 1]) <= d(p) + 1e-6 && v[i - 1].riga.ultima_il <= p.riga.ultima_il)));
  const media = f => { const q = P.filter(p => p.f === f); return q.reduce((s, p) => s + d(p), 0) / q.length; }; ['mai', 'oltre', 'anno', 'mesi', 'vicini'].forEach((f, i, v) => assert.ok(!i || media(v[i - 1]) < media(f), f));
  const due = [{ f: 'mesi', x: 100, y: 100, riga: { id: 'a' } }, { f: 'mai', x: 120, y: 100, riga: { id: 'b' } }], chi = (x, y, f) => { const p = m.rlVicina(due, x, y, f); return p && p.riga.id; };
  assert.equal(chi(104, 98), 'a'); assert.equal(chi(118, 100), 'b'); assert.equal(chi(112, 100), 'b'); assert.equal(chi(112, 100, 'mesi'), 'a'); assert.equal(chi(119, 100, 'mesi'), 'b'); assert.equal(chi(200, 100), null);
  assert.match(IDX, /\.rl-scelta > \.rl-riprendi, \.rt \.rl-scelta > \.rl-duo \{ display: none/);
});
prova('cambiata la misura (telefono girato) il cielo si ridisegna e le stelle da toccare seguono; «Vedi tutti» toglie la fascia', () => {
  const eventi = {}, scena = { clientWidth: 390, clientHeight: 172, setAttribute() {}, innerHTML: '', parentElement: { querySelectorAll: () => [], classList: { toggle() {} } } };
  const m = mondo({ window: { addEventListener: (k, f) => { eventi[k] = f; } }, app: { querySelector: q => (q === '.rl-scena' ? scena : null), querySelectorAll: () => [] } });
  m.LS.righe = [r('a', 3), r('b', 90), r('c', null)]; m.pagina(); m.rlDipingi(); const prima = m.RL.punti.map(p => p.x);
  scena.clientWidth = 844; scena.clientHeight = 230; eventi.resize();
  assert.deepEqual(m.RL.punti.map(p => p.x), m.rlPunti(m.RL.conti, 844, 230).map(p => p.x)); assert.notDeepEqual(m.RL.punti.map(p => p.x), prima);
  assert.match(PL, /id="rl-tutti">Vedi tutti</); assert.match(PL, /getElementById\('rl-tutti'\)\.onclick = \(\) => rlScegliFascia\(LS\.fascia\)/);
});
prova('la prossima azione: appuntamento o rientro, il primo che viene; scaduta solo per chi sta in coda; le parole della card', () => {
  const g = (ultima, rientro, x) => r('a', ultima, { rientro_il: rientro == null ? null : fa(-rientro).slice(0, 10), ...x }), p = (...a) => { const y = L.prossimaAzione(g(...a), OGGI); return y && y.tra; };
  const f = (...a) => [L.fasciaProssima(g(...a), OGGI), L.fraseProssima(g(...a), OGGI).testo];
  assert.equal(p(10, null), null); assert.equal(p(10, 5), 5); assert.equal(p(-4, null), 4); assert.equal(p(-4, 2), 2); assert.equal(p(-4, 9), 4);
  assert.equal(p(-4, -30), 4);   // il rientro è passato ma c'è un appuntamento: non è scaduta
  assert.equal(p(0, null), null); assert.equal(p(0, null, { ultima_fase: null }), 0);   // oggi: fatta (con l'esito) o ancora da fare
  for (const categoria of ['Unlinked', 'Ex Partner/Cliente']) { assert.equal(p(10, -5, { categoria }), null); assert.equal(p(10, 5, { categoria }), 5); }
  for (const categoria of [null, 'Archiviato']) assert.equal(p(10, 5, { categoria }), null);
  assert.deepEqual([0, 7, 8, 30, 31, -1].map(n => f(10, n)[0]), ['sette', 'sette', 'trenta', 'trenta', 'dopo', 'scadute']);
  assert.deepEqual([f(10, 0)[1], f(10, 1)[1], f(10, 23)[1], f(-4, null, { ultima_modalita: 'PM 1a1' })[1]], ['Oggi', 'Domani', 'Tra 23 giorni · 17 gen', 'Tra 4 giorni · 29 dic · pm 1a1']);
  assert.deepEqual([-1, -2, -30, -90, -364, -365, -800].map(n => f(10, n)[1]), ['Scaduta ieri', 'Scaduta da 2 giorni', 'Scaduta da 1 mese', 'Scaduta da 3 mesi', 'Scaduta da 12 mesi', 'Scaduta da 1 anno', 'Scaduta da 2 anni']);
  assert.deepEqual(f(10, null), ['senza', 'Nessuna prossima azione']);
  assert.deepEqual(L.prossimaAzione(null, OGGI), null);
  const CODA = fs.readFileSync(path.join(__dirname, '../../coda.js'), 'utf8').match(/CATEGORIE_ESCLUSE = (\[.*?\])/)[1], QUI = leggi('lista.js').match(/SENZA_CODA = (\[.*?\])/)[1]; assert.equal(QUI, CODA);
});
prova('orbite per prossima azione: conti, elenco e ordine vanno insieme, dal centro in fuori', () => {
  const righe = [400, 31, 30, 8, 7, 0, -1, -200, null].map((n, i) => r('q' + i, i % 2 ? 20 : null, { rientro_il: n == null ? null : fa(-n).slice(0, 10) }));
  const o = { utenteId: 'io', oggi: OGGI, orbite: 'prossima' }, c = L.contaFasce(righe, o);
  assert.deepEqual([c.totale, c.sette, c.trenta, c.dopo, c.scadute, c.senza], [9, 2, 2, 2, 2, 1]);
  for (const k of ['sette', 'trenta', 'dopo', 'scadute', 'senza']) assert.deepEqual(L.filtraContatti(righe, { ...o, fascia: k, ordine: 'prossima' }).map(x => x.id), c.nomi[k].map(x => x.id));
  assert.deepEqual(L.filtraContatti(righe, { ...o, ordine: 'prossima' }).map(x => x.id), ['q7', 'q6', 'q5', 'q4', 'q3', 'q2', 'q1', 'q0', 'q8']);
});
prova('la scelta delle orbite: resta sul dispositivo, toglie la fascia, cambia tasti, scritta e frase; il cielo regge i conti veri', async () => {
  const memoria = {}, localStorage = { getItem: k => memoria[k] || null, setItem: (k, v) => { memoria[k] = v; } };
  const m = mondo({ localStorage }); m.LS.righe = Array.from({ length: 375 }, (_, i) => r('p' + i, 20, { rientro_il: fa(i < 10 ? -i : i < 55 ? -60 : i < 360 ? i : 0).slice(0, 10), ...(i >= 360 ? { rientro_il: null } : {}) }));
  assert.match(m.pagina(), /Orbite: ultima azione/); m.rlScegliFascia('mesi'); assert.equal(m.LS.ordine, 'fermi');
  m.sceltaDa = async (t, voci) => voci.find(v => v.k === 'prossima');
  await m.rlScegliOrbite(); assert.deepEqual([m.LS.fascia, m.LS.ordine, memoria.mb21_orbite], [null, 'az', 'prossima']);
  const h = m.pagina(); assert.match(h, /Orbite: prossima azione/); assert.match(h, /data-rl-fascia="scadute"/); assert.doesNotMatch(h, /data-rl-fascia="mai"|undefined|NaN/); assert.match(h, /con un'azione nei prossimi 7 giorni/);
  assert.equal(m.rlFrase(m.LS.righe[1]).testo, 'Domani');
  for (const [w, hh] of [[358, 172], [288, 172], [728, 230], [420, 330]]) { const P = m.rlPunti(m.RL.conti, w, hh); assert.ok(P.length >= 200, `${w}: ${P.length}`); assert.ok(P.some(x => x.f === 'senza')); for (const x of P) assert.equal(x.f, L.fasciaProssima(x.riga, OGGI)); assert.doesNotMatch(m.rlScena(m.RL.conti, 'scadute', w, hh), /NaN|undefined/); }
  m.rlScegliFascia('scadute'); assert.equal(m.LS.ordine, 'prossima'); m.rlScegliFascia('senza'); assert.equal(m.LS.ordine, 'az');
  assert.equal(mondo({ localStorage }).rlOrbite(), 'prossima'); assert.equal(mondo({ localStorage, OGGI_V5: false }).rlOrbite(), 'ultima'); memoria.mb21_orbite = 'boh'; assert.equal(mondo({ localStorage }).rlOrbite(), 'ultima');
});
prova('le lettere: il primo nome di ogni iniziale, accenti compresi, cifre e segni sotto «#»; solo quelle che ci sono', () => {
  const nomi = ['3 Archi', 'ada', 'Àlvaro', 'Bea', 'Élio', 'Zeno'].map((nome, i) => r('l' + i, 1, { nome })), v = L.filtraContatti(nomi, { utenteId: 'io', oggi: OGGI });
  assert.deepEqual(L.lettereElenco(v), [['#', 0], ['A', 1], ['B', 3], ['E', 4], ['Z', 5]].map(([lettera, posto]) => ({ lettera, posto })));
  assert.deepEqual(L.lettereElenco([]), []); assert.match(PL, /rlLettere\(trovati\)/);
});
prova('agganci: interruttore, script, nessuna lettura o scrittura sua, «Riduci movimento»', () => {
  assert.match(LR, /^const LISTA_ROTTA = true;/m); assert.doesNotMatch(LR, /supa\b|dbq\(/);
  const p = IDX.indexOf('src="pagina-lista-rotta.js?v='); assert.ok(p > IDX.indexOf('src="pagina-lista.js?v=') && p > IDX.indexOf('src="pagina-rotta.js?v='));
  assert.match(PL, /rotta = typeof listaRotta === 'function' && listaRotta\(\)/); assert.match(IDX, /prefers-reduced-motion: reduce\) \{ \.rl-scena\.entra/);
  assert.equal(mondo().listaRotta(), true); assert.equal(mondo({ OGGI_V5: false }).listaRotta(), false);
});
coda.then(() => console.log(`\n${ok} prove superate`)).catch(e => { console.error(e); process.exit(1); });
