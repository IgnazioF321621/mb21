// Prova dell'Agenda con la veste de «La rotta» (Ignazio 25/12/2026, pagina-agenda-rotta.js): il cielo della giornata, la cosa che conta adesso, le tessere. Dati inventati.
// Uso: node tools/banco/prova_agenda_rotta.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const A = require('../../agenda.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const AR = leggi('pagina-agenda-rotta.js'), PA = leggi('pagina-agenda.js'), PO = leggi('pagina-oggi.js'), IDX = leggi('index.html');
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK  ' + nome); };
const OGGI = '2026-12-25', q = (o, g = OGGI) => Date.parse(A.isoDaRoma(g, o));

function mondo({ tutti = false, v5 = true, tre = false } = {}) {
  const ctx = { console, Date, Math, JSON, Number, String, Array, Set, MB21Agenda: A, MB21Coda: { oggiRoma: () => OGGI }, AG: { giorno: OGGI, azioni: [], vista: 'compiti' }, CONF: { righe: [] }, giornoV5: () => v5, largo: () => tre,
    guardoUno: () => false, mentreGuardo: () => false, vediTutti: () => tutti, visto: () => ({ id: 'io' }), eAdmin: () => true, elencoVoci: x => x.join(' e '), quandoChiudereV5: a => a.quandoScritto || 'ieri 18:00', ic: n => `[${n}]`,
    esc: s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    vociSezioni: () => [['oggi', 'Oggi', 'a', ''], ['prossimi', 'Prossimi 7 giorni', 'b', ''], ['calendario', 'Calendario', 'c', ''], ['compiti', 'Compiti', 'd', 7], ['abitudini', 'Abitudini', 'e', ''], ['feedback', 'Feedback', 'f', ''], ['chiudere', 'Da chiudere', 'g', '100+'], ['tag', 'Tag', 'h', '']] };
  vm.createContext(ctx);
  vm.runInContext(AR + ';this.RA = RA; this.raCentroHtml = raCentroHtml; this.raVoci = raVoci;', ctx);
  return ctx;
}
const voce = (ora, x) => ({ t: q(ora), f: q(ora) + 3600000, ora: ora.replace(/^0/, ''), titolo: 'PM · Persona <b>', conta: true, attr: 'data-evento="x"', ...x });
const W = mondo(), centro = (voci, ora, g = OGGI) => { const c = W.raCentro(voci, g, OGGI, q(ora)); return [c.sopra, c.grande]; };

prova('la scritta al centro: il prossimo, in corso, finiti, giornata libera, altri giorni', () => {
  const v = [voce('09:30', { fatto: true }), voce('15:20'), voce('21:30')];
  assert.deepEqual(centro(v, '13:00'), ['Il prossimo è tra', '2 h 20']);
  assert.deepEqual(centro(v, '15:15'), ['Il prossimo è tra', '5 min']);
  assert.deepEqual(centro(v, '15:40'), ['Adesso, ancora', '40 min']);
  assert.deepEqual(centro(v, '23:00'), ['Impegni fatti oggi', '1 su 3']);
  assert.deepEqual(centro([], '13:00'), ['Oggi', 'Libero']);
  assert.deepEqual(centro(v, '13:00', '2026-12-27'), ['3 impegni, il primo alle', '9:30']);
  assert.deepEqual(centro(v, '13:00', '2026-12-20'), ['Impegni fatti', '1 su 3']);
  assert.equal(W.raCentro(v, OGGI, OGGI, q('13:00')).v, v[1]);   // il tocco apre proprio quello
});
prova('spazi e impegni ricevuti si vedono ma non entrano in «fatti su»; «Non posso» non è il prossimo', () => {
  assert.deepEqual(centro([voce('08:00', { conta: false }), voce('09:30', { fatto: true })], '23:00'), ['Impegni fatti oggi', '1 su 1']);
  assert.deepEqual(centro([voce('08:00', { conta: false })], '23:00'), ['Per oggi', 'Finito']);
  assert.deepEqual(centro([voce('14:00', { no: true }), voce('16:00')], '13:00'), ['Il prossimo è tra', '3 h']);
});
prova('il cielo: la cometa solo oggi, una stella per impegno, si allarga se serve, mai NaN, testi protetti', () => {
  const v = [voce('09:30', { fatto: true }), voce('15:20'), voce('21:30')];
  for (const [w, h] of [[320, 262], [390, 262], [728, 330], [640, 330]]) for (const ora of [null, 0, 6.2, 13, 15.6, 23.9]) {
    const s = W.raScena(v, OGGI, ora, w, h, q('13:00'));
    assert.doesNotMatch(s, /NaN|undefined|Infinity/);
    assert.equal(s.includes('ra-scia'), ora != null);
    assert.equal((s.match(/<polygon points="[^"]*" fill="#(fff|DCE3FF)"/g) || []).length, 2);
  }
  assert.deepEqual({ ...W.raFascia(v, OGGI) }, { da: 7, a: 23 });
  assert.deepEqual({ ...W.raFascia([voce('05:30'), voce('23:30')], OGGI) }, { da: 5, a: 24 });
  assert.match(W.raCentroHtml(W.raCentro(v, OGGI, OGGI, q('13:00'))), /&lt;b&gt;/);
});
prova('un appuntamento detto al telefono (dalla coda) non è «fatto» finché non è passato, e non prende la fine della telefonata', () => {
  Object.assign(W, { classeCat: () => '', segnoCoach: () => '', spaziDelGiorno: () => [], ricevutiDelGiornoMB: () => [] });
  const e = { id: 't1', tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'PM Fissato', completata: true, inizio: '2026-12-25T10:00:00Z', fine: '2026-12-25T10:10:00Z', data_scelta: '2026-12-25T17:00:00Z', quando: '2026-12-25T17:00:00Z', contatti: { nome: 'Nora Bellini' } };
  const [v] = W.raVoci([e], {});
  assert.deepEqual([v.ora, v.fatto, v.conta, v.f, v.sotto], ['18:00', false, false, null, 'PM Fissato']);
  assert.deepEqual(centro([v], '13:00'), ['Il prossimo è tra', '5 h']);
});
prova('i compleanni e gli altri riquadri del Giorno hanno un posto scritto per la classe che esce davvero', () => {
  assert.match(PA, /<div class="ag-compleanni">/); assert.match(IDX, /\.ra-giorno \.ag-compleanni, \.ra-giorno \.ag-so-giorno \{ order: 4; \}/);
});
prova('compleanni: card stretta con i tre tasti; dopo il messaggio resta solo il nome, per oggi e senza nomi in memoria', () => {
  const mem = {}, c = { AG: { giorno: OGGI }, guardoUno: () => false, mentreGuardo: () => false, vediTutti: () => false, visto: () => ({ id: 'io' }), ST: { utente: { id: 'io' } }, MB21Coda: { oggiRoma: () => OGGI }, JSON, Set, Array, Object, Date, Math, Promise, classeCat: () => 'cat-prospect', ic: n => `[${n}]`, esc: s => String(s).replace(/</g, '&lt;'),
    contattaHtml: (t, solo) => `<div class="contatta">${t}|${solo}</div>`, localStorage: { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; } } };
  c.AG.compleanni = { chiave: `io|${OGGI}`, righe: [{ id: 'c1', nome: 'Nora <Bellini', telefono: '+39' }, { id: 'c2', nome: 'Davide Corsi', telefono: '+39' }] };
  vm.createContext(c);
  vm.runInContext(require('./finti_segni.js').SEGNI + PA.slice(PA.indexOf('const chiaveCompleanni ='), PA.indexOf('async function caricaCompleanni')) + PA.slice(PA.indexOf('function compleanniHtml('), PA.indexOf('// Chi torna in coda in un giorno')), c);
  assert.equal((c.compleanniHtml(OGGI).match(/class="contatta">\+39\|true/g) || []).length, 2);
  c.segnaCompleannoScritto('c1', OGGI); c.segnaCompleannoScritto('c1', OGGI);
  const h = c.compleanniHtml(OGGI);
  assert.equal((h.match(/class="contatta"/g) || []).length, 1); assert.match(h, /ag-compleanno chiusa"><button[^>]*data-compleanno="c1">\[compleanno\]<b>Nora &lt;Bellini<\/b><\/button><\/div>/);
  assert.deepEqual(Object.keys(JSON.parse(mem.mb21_segni).voci), ['compleanno|c1']); assert.doesNotMatch(mem.mb21_segni, /Nora/);
  assert.equal(c.compleanniHtml(OGGI).includes('chiusa'), true); vm.runInContext("this.domani = compleanniScritti('2026-12-26')", c); assert.equal(c.domani.length, 0);   // domani si riparte
});
prova('la cosa che conta adesso: prima gli esiti mancanti, poi le conferme di oggi, poi niente se il prossimo è già nel cielo', () => {
  const a = { id: 'z1', tipo_azione: 'Piano Marketing', modalita: 'PM 1a1', inizio: '2026-12-24T17:00:00Z', contatti: { nome: 'Davide Corsi' } }, v = [voce('15:20')], ora = q('13:00');
  const p = W.raProposta(v, [a], OGGI, ora, []);
  assert.equal(p.titolo, "Com'è andata con Davide Corsi?"); assert.match(p.perche, /ieri alle 18:00: manca solo l'esito/); assert.equal(p.chiave, 'chiudere|z1');   // in memoria solo codici
  assert.equal(W.raProposta(v, [a], OGGI, ora, ['chiudere|z1']), null);
  W.AG.azioni = [{ id: 'c1', inizio: new Date(q('15:20')).toISOString(), contatti: { nome: 'Nora Bellini' } }]; W.CONF.righe = [{ id: 'c1' }];
  assert.equal(W.raProposta(v, [], OGGI, ora, []).titolo, 'Confermare con Nora Bellini');
  assert.equal(W.raProposta(v, [], OGGI, q('16:00'), []), null);   // già cominciato: niente conferma
  W.CONF.righe = [];
  assert.equal(W.raProposta(v, [], OGGI, q('23:00'), []).si.go, 'domani');
  assert.equal(W.raProposta([], [], OGGI, ora, []).si.go, 'fissa');
  assert.equal(mondo({ tutti: true }).raProposta([], [], OGGI, ora, []), null);
});
prova('«Altro nell\'Agenda»: sei tessere col loro numero, quella aperta segnata', () => {
  const h = W.raAltro();
  assert.deepEqual([...h.matchAll(/data-wd-sezione="(\w+)"/g)].map(m => m[1]), ['prossimi', 'compiti', 'abitudini', 'feedback', 'chiudere', 'tag']);
  assert.match(h, /data-wd-sezione="compiti" class="scelta" aria-current="true">\[d\]<b class="rt-num">7/); assert.match(h, />100\+</);
});
prova('agganci: interruttore, script, nessuna lettura o scrittura sua, «Riduci movimento», spenta dove c\'è la pagina a tre colonne', () => {
  assert.match(AR, /^const AGENDA_ROTTA = true;/m); assert.doesNotMatch(AR, /supa\b|dbq\(/); assert.match(AR, /prefers-reduced-motion: reduce/);
  const p = IDX.indexOf('src="pagina-agenda-rotta.js?v='); assert.ok(p > IDX.indexOf('src="pagina-agenda.js?v=') && p > IDX.indexOf('src="pagina-rotta.js?v='));
  assert.match(PA, /const inRotta = \(\) => typeof agRotta === 'function' && agRotta\(\);/); assert.match(PO, /typeof agRotta === 'function' && agRotta\(\)/);
  assert.equal(W.agRotta(), true); assert.equal(mondo({ tre: true }).agRotta(), false); assert.equal(mondo({ v5: false }).agRotta(), false);
});
console.log(`\n${ok} prove superate`);
