// Prova della Lista Nomi con la veste de «La rotta» (Ignazio 25/12/2026, pagina-lista-rotta.js): le fasce di tempo, «Da riprendere adesso», il cielo. Dati inventati.
// Uso: node tools/banco/prova_lista_rotta.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const LR = leggi('pagina-lista-rotta.js'), PL = leggi('pagina-lista.js'), IDX = leggi('index.html');
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK  ' + nome); };
const OGGI = '2026-12-25', fa = g => new Date(Date.parse(OGGI + 'T12:00:00Z') - g * 864e5).toISOString();
const r = (id, g, x) => ({ id, user_id: 'io', nome: 'Persona ' + id, categoria: 'Prospect', telefono: '+39333000', ultima_il: g == null ? null : fa(g), ultimo_tipo: 'Contatto', ultima_modalita: 'Telefonata', ultima_fase: 'Richiamare', ...x });

prova('le fasce seguono le parole della card: «Fermo da 6 mesi» in 1-6 mesi, «Fermo da 7 mesi» in Oltre 6 mesi', () => {
  const f = g => [L.fasciaDi(r('a', g), OGGI), L.fraseCard(r('a', g), OGGI).testo.split(' · ')[0]];
  assert.equal(L.fasciaDi(r('a', null), OGGI), 'mai');
  assert.deepEqual([f(-4)[0], f(0)[0], f(29)[0]], ['vicini', 'vicini', 'vicini']);
  assert.deepEqual(f(30), ['mesi', 'Fermo da 1 mese']); assert.deepEqual(f(209), ['mesi', 'Fermo da 6 mesi']);
  assert.deepEqual(f(210), ['oltre', 'Fermo da 7 mesi']);
});
prova('i conti dei tasti sono quelli dell\'elenco, con ogni filtro; la somma fa il totale', () => {
  const righe = [null, -3, 0, 12, 29, 30, 100, 209, 210, 400, 900].flatMap((g, i) => ['Prospect', 'Cliente', 'Archiviato', null].map(c => r(`${i}${c}`, g, { categoria: c }))).concat(r('altro', 3, { user_id: 'due' }));
  for (const filtro of ['lista', 'prospect', 'clienti', 'archiviati', 'senza', 'partner']) {
    const c = L.contaFasce(righe, { filtro, utenteId: 'io', oggi: OGGI });
    assert.equal(c.vicini + c.mesi + c.oltre + c.mai, c.totale);
    assert.equal(c.totale, L.contaFiltri(righe, { utenteId: 'io' })[filtro]);
    for (const fascia of ['vicini', 'mesi', 'oltre', 'mai']) assert.equal(L.filtraContatti(righe, { filtro, utenteId: 'io', oggi: OGGI, fascia }).length, c[fascia]);
  }
  assert.equal(L.contaFasce(righe, { utenteId: 'io', oggi: OGGI }).futuri, 4);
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
  const ctx = { console, Math, Number, String, Object, Array, Set, MB21Lista: L, MB21Coda: { oggiRoma: () => OGGI }, OGGI_V5: true, BLOCCO: 40, ST: { tab: 'lista', catalogo: null }, LS: { righe: [], filtro: 'lista', ordine: 'az', testo: '', fascia: null, ordinePrima: null },
    vediTutti: () => false, visto: () => ({ id: 'io' }), eAdmin: () => false, utentiLista: () => 'io', codiciQui: () => null, codaCompleta: () => [], saltateAdesso: () => [], aspettoAdesso: () => 'scuro', chipPartnerSelect: () => '', versione: () => '', ic: n => `[${n}]`,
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
  for (const [w, h] of [[320, 156], [390, 156], [728, 230], [340, 330], [420, 330]]) for (const f of [null, 'vicini', 'mesi', 'oltre', 'mai']) for (const c of [{ totale: 1, vicini: 1, mesi: 0, oltre: 0, mai: 0 }, { totale: 9000, vicini: 1, mesi: 999, oltre: 3000, mai: 5000 }]) {
    const s = m.rlScena(c, f, w, h), stelle = [...s.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="[\d.]+" fill="(#\w+)" opacity/g)];
    assert.doesNotMatch(s, /NaN|undefined|Infinity/); assert.ok(stelle.length >= 1 && stelle.length <= 402, stelle.length);
    for (const x of stelle) assert.ok(+x[1] > 0 && +x[1] < w && +x[2] > 0 && +x[2] < h);
    assert.equal(stelle.some(x => x[3] === '#FFC94A'), !!f && c[f] > 0);
  }
});
prova('agganci: interruttore, script, nessuna lettura o scrittura sua, «Riduci movimento»', () => {
  assert.match(LR, /^const LISTA_ROTTA = true;/m); assert.doesNotMatch(LR, /supa\b|dbq\(/);
  const p = IDX.indexOf('src="pagina-lista-rotta.js?v='); assert.ok(p > IDX.indexOf('src="pagina-lista.js?v=') && p > IDX.indexOf('src="pagina-rotta.js?v='));
  assert.match(PL, /rotta = typeof listaRotta === 'function' && listaRotta\(\)/); assert.match(IDX, /prefers-reduced-motion: reduce\) \{ \.rl-scena\.entra/);
  assert.equal(mondo().listaRotta(), true); assert.equal(mondo({ OGGI_V5: false }).listaRotta(), false);
});
console.log(`\n${ok} prove superate`);
