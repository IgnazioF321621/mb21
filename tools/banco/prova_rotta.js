// Prova de «La rotta» (Ignazio 25/12/2026): i conti della nuova «Oggi» (dashboard.js) e la pagina (pagina-rotta.js) in un finto mondo; dati inventati.
// Uso: node tools/banco/prova_rotta.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const D = require('../../dashboard.js'), A = require('../../agenda.js'), L = require('../../lista.js'), C = require('../../check.js');
const { Nodo } = require('../design/mini_dom.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const OGGI = '2026-12-25', OB = { mese: '2026-12-01', pm: 6, contatti: 45, sponsor_gruppo: 2, vpg: 1800, vpg_amway: 1120.4 };
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK  ' + nome); };
const piano = x => JSON.parse(JSON.stringify(x));

prova('i numeri: valore, obiettivo, previsto a oggi e lo stesso giorno del mese prima', () => {
  const giorni = [{ data: '2026-11-03', pm: 1, contatti: 4 }, { data: '2026-11-25', pm: 2, contatti: 1 }, { data: '2026-11-26', pm: 9, contatti: 9 }, { data: '2026-12-02', pm: 2, contatti: 31 }];
  const m = D.rotta({ checkMesi: [{ mese: '2026-12-01', pm: 2, contatti: 31 }], obiettivi: [OB, { mese: '2026-11-01', vpg_amway: 1640.2 }], giorni, oggi: OGGI });
  assert.deepEqual(m.map(x => [x.k, x.v, x.t, x.p]), [['piani', 2, 6, 5], ['contatti', 31, 45, 36], ['iscritti', 0, 2, 2], ['punti', 1120, 1800, 1452]]);
  assert.deepEqual(m[0].prima, { giorno: '2026-11-25', v: 3 });   // il 26 non conta
  assert.deepEqual(m[3].prima, { mese: '2026-11-01', v: 1640 });   // i Punti: tutto il mese
  assert.equal(D.stessoGiornoPrima('2026-03-31'), '2026-02-28');
  assert.equal(D.stessoGiornoPrima('2027-01-10'), '2026-12-10');
});
prova('mai numeri inventati: senza obiettivo, senza file Amway e senza storia i campi sono null', () => {
  const m = D.rotta({ checkMesi: [], obiettivi: [], giorni: null, oggi: OGGI });
  assert.deepEqual(m.map(x => [x.v, x.t, x.p, x.prima]), [[0, null, null, null], [0, null, null, null], [0, null, null, null], [null, null, null, null]]);
  assert.ok(m.every(x => D.fraseMeta(x, 0) === ''));
  assert.equal(D.rotta({ checkMesi: [], obiettivi: [], giorni: [{ data: '2026-12-03', pm: 1 }], oggi: OGGI })[0].prima, null);   // chi ha cominciato questo mese
  assert.equal(D.settimanaPrima(null, '2026-12-12', '2026-12-18'), null);
  assert.equal(D.settimanaPrima([{ data: '2026-12-15', contatti: 2 }], '2026-12-12', '2026-12-18'), null);   // la storia comincia dopo
  assert.equal(D.settimanaPrima([{ data: '2026-12-01', contatti: 9 }, { data: '2026-12-15', contatti: 2 }], '2026-12-12', '2026-12-18'), 2);
});
prova('la frase accanto alla cometa', () => {
  const f = (v, t, p, k = 'contatti', oggi = 0) => D.fraseMeta({ k, v, t, p }, oggi);
  assert.deepEqual([f(8, 11, 5), f(5, 11, 5), f(4, 11, 5), f(2, 11, 5), f(11, 11, 5), f(19, 11, 5)],
    ['sei 3 più avanti', 'sei in linea', 'ne manca 1', 'ne mancano 3', 'obiettivo raggiunto', 'obiettivo superato di 8']);
  assert.equal(f(4, 6, 5, 'piani', 1), 'con l\'agenda di oggi ci arrivi');
  assert.equal(f(2, 6, 5, 'piani', 1), 'ne mancano 3');   // uno solo non basta: non si promette
});
const riga = (motivo, id, cat, x) => ({ id, nome: 'Persona ' + id, categoria: cat, ...x });
const elenco = () => D.elencoOggi([], [riga('rio', 'R', 'Cliente', { prodotto: 'Prodotto finto' })], [riga('ds', 'D', 'Prospect', { scadutoDa: 2 })],
  [riga('coda', 'P', 'Partner'), riga('coda', 'A', 'Prospect'), riga('coda', 'H', 'Prospect', { richiamo: '17:00' })], [], []);
prova('la proposta segue l\'obiettivo toccato; messa da parte una riga, viene la successiva; finite, nessuna', () => {
  const c = (meta, via) => { const r = D.rigaDaProporre(elenco(), meta, via); return r && D.chiaveRiga(r); };
  assert.deepEqual(['piani', 'contatti', 'iscritti', 'punti'].map(m => c(m)), ['coda|H', 'coda|H', 'ds|D', 'rio|R']);
  assert.deepEqual(['piani', 'contatti', 'iscritti', 'punti'].map(m => c(m, ['coda|H', 'ds|D', 'rio|R'])), ['coda|A', 'coda|P', 'coda|A', 'coda|P']);
  assert.equal(c('piani', ['coda|H', 'ds|D', 'rio|R', 'coda|A', 'coda|P']), null);
  assert.equal(D.rigaDaProporre(D.elencoOggi([], [], [], [], [], []), 'piani'), null);
});

// ── La pagina ──
const PO = leggi('pagina-oggi.js'), PR = leggi('pagina-rotta.js'), IDX = leggi('index.html'), DASH = leggi('pagina-dashboard.js');
function mondo({ obiettivi = [OB], righe = elenco(), offline = false, ora = 10, mancanti = false, altro = false, memoria = {}, dati = true } = {}) {
  const app = new Nodo(), vai = [], esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ctx = { console, Promise, Date, Intl, Math, JSON, Number, String, Array, Object, Set, Map, setTimeout: f => f(), clearTimeout() {}, app, esc, ic: n => `[${n}]`,
    MB21Agenda: A, MB21Lista: L, MB21Check: C, MB21Dashboard: D, MB21Mappa: { nomeLeggibile: n => n }, MB21Coda: { oggiRoma: () => OGGI },
    localStorage: { getItem: k => memoria[k] || null, setItem: (k, v) => { memoria[k] = v; } },
    ST: { tab: 'oggi', oggi: OGGI, stato: { contatti_al_giorno: 5 }, risultato: { coda: [] }, offline, utente: { id: 'io' } }, LV: { vista: 'home' }, LS: {}, AVV: {}, PS: { persone: [] },
    DS: { dati: dati ? { giorni: 7, obiettiviMancanti: mancanti, ultimoCheck: null } : null, checkMesi: [{ mese: '2026-12-01', pm: 2, contatti: 31 }], obiettivi }, CK: { giorni: null },
    visto: () => ({ id: 'io', partner_id: 'P1' }), guardoAltri: () => altro, guardoUno: () => altro, mentreGuardo: () => altro, chiediRicevuti: () => ({ data: [], error: null }), vediTutti: () => false, eAdmin: () => false, oraRoma: () => ora, ORA_CHECK: 20, dataEstesa: () => 'venerdì 25 dicembre',
    nuovoInAvvio: () => false, percorsoDash: () => null, elencoDiOggi: () => righe, elencoVoci: x => x.join(', '), dashboardTesta: (a, b) => `<i id="testa-${a}-${b}"></i>`, rigaTelefonoHtml: () => '', percheHtml: () => '', cerchiettoProfilo: () => '',
    versione: () => '', TRAINING_VISIBILE: true, numeroDaChiamare: t => (t && t.startsWith('+') ? t : null), copiatoDi: () => null, mostraToast: (t, annulla) => vai.push(['avviso', t, annulla]), vaiLV: (v, x) => vai.push(['lv', v, x || null]),
    apriObiettivi: () => vai.push(['obiettivi']), foglioSegnala() {}, mostraTab: async () => vai.push(['tab', ctx.ST.tab]), scegliAggiungi: () => vai.push(['aggiungi']), nuovoAppuntamento: async o => { vai.push(['appuntamento', o]); return null; },
    caricaOggi() {}, window: {}, document: { getElementById: id => app.getElementById(id), querySelector: () => null } };
  vm.createContext(ctx);
  ctx.disegnaOggi = () => ctx.disegnaOggiV5();
  vm.runInContext(require('./finti_segni.js').SEGNI + PO + '\n' + PR + ';this.O5 = O5; this.RT = RT; this.mete = rtMete; this.scena = rtScena; this.prossimo = rtProssimo; this.al = rtAl; this.alGiorno = rtAlGiorno;', ctx);
  Object.assign(ctx.O5, { di: 'io', giorno: OGGI, appuntamenti: { totale: 2, fatti: 1 }, incontri: [{ ora: '09:00', tipo: 'Appuntamento', chiuso: true }, { ora: '', tipo: 'Appuntamento', chiuso: false }], ricevutiOggi: [], training: { daRipassare: 8, fatteOggi: 12, fila: 5 }, settimana: Array.from({ length: 7 }, (_, i) => ({ giorno: `2026-12-${19 + i}`, n: i })) });
  ctx.disegnaOggiV5();
  return { ctx, app, vai, memoria, testo: () => app.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') };
}
prova('la pagina: una cosa sola in primo piano, le giornate con i confronti, le righe da aprire', () => {
  const W = mondo(), t = W.testo();
  assert.match(t, /2 su 6 Piani/); assert.match(t, /Chi sentire adesso Richiamare Persona H › Vi eravate detti oggi alle 17:00\. Apri la scheda \[lampo\] Prepara Più tardi Ignora/);
  assert.match(t, /Contatti 0 su 5 ieri 5 Incontri 1 su 2 senza orario Ripasso 12 su 20 5 giorni di fila/);
  assert.match(t, /21 contatti/);
  for (const x of ['Il tuo ritmo', 'Segni Vitali', 'I tuoi traguardi', 'Le tue linee', 'Aspetto']) assert.ok(t.includes(x), x);
  assert.equal((W.app.innerHTML.match(/class="rt-si"/g) || []).length, 1);
  assert.match(W.app.innerHTML, /class="rt scuro"/);
  assert.ok(W.app.innerHTML.includes('testa-true-true'));   // gli avvisi di prima, senza il banner doppio degli obiettivi
});
prova('«Più tardi» e «Ignora»: si passa alla successiva senza scrivere nel database, con l\'annulla; resta anche riaprendo; la memoria ha solo codici', () => {
  const W = mondo();
  W.app.clic('[data-rt-salta]', 1);
  assert.match(W.testo(), /Dare seguito a Persona D/);
  assert.equal(W.vai[0][1], 'Messa da parte per oggi');
  assert.doesNotMatch(JSON.stringify(W.memoria), /Persona/);
  assert.match(mondo({ memoria: W.memoria }).testo(), /Dare seguito a Persona D/);
  W.vai[0][2](); assert.match(W.testo(), /Richiamare Persona H/);
  W.app.clic('[data-rt-salta]', 0); assert.equal(W.vai[1][1], 'Torna fra 2 ore');
  assert.doesNotMatch(PR, /supa\b/);   // la pagina non legge e non scrive da sola
});
prova('i tocchi: scheda, contatti di oggi, nome nuovo, appuntamento, obiettivo toccato', () => {
  const W = mondo();
  W.app.clic('[data-rt="persona"]'); W.app.clic('[data-rt="oggi"]'); W.app.clic('[data-rt="appuntamento"]');
  assert.deepEqual(piano(W.vai), [['lv', 'persona', { persona: 'coda|H' }], ['lv', 'oggi', null], ['appuntamento', { resta: true }]]);
  W.app.clic('[data-rt="nome"]'); assert.deepEqual(piano(W.vai[3]), ['tab', 'lista']);
});
prova('senza obiettivi: il primo passo è sceglierli; senza rete, e a elenco vuoto frasi chiare, niente azioni che non si possono fare', () => {
  const N = mondo({ obiettivi: [], mancanti: true });
  assert.match(N.testo(), /Scegliere gli obiettivi del mese/); assert.match(N.testo(), /Piani nel mese/);
  N.app.clic('[data-rt="obiettivi"]'); assert.deepEqual(piano(N.vai), [['obiettivi']]);
  const O = mondo({ offline: true, dati: false });
  assert.match(O.testo(), /I numeri del mese ora non si leggono/); assert.doesNotMatch(O.testo(), /Nuovo nome/); assert.doesNotMatch(O.testo(), /undefined|NaN|null/);
  const V = mondo({ righe: D.elencoOggi([], [], [], [], [], []) });
  assert.match(V.testo(), /Oggi nessuno da sentire/); assert.match(V.testo(), /Aggiungi un nome/);
  assert.match(mondo({ righe: D.elencoOggi([], [], [], [], [], []), altro: true }).testo(), /Aggiungi un nome/);   // guardando un altro, come sul suo telefono (29/12/2026)
});
prova('«Incontri» (controllo del 25/12): il prossimo anche se ricevuto; mai «finiti per oggi» se il conto non è pieno; «all\'8», «all\'11»', () => {
  const W = mondo(), O = W.ctx.O5, fra = h => new Date(Date.now() + h * 3600000).toISOString();
  const f = (incontri, ricevuti, ap) => { O.incontri = incontri; O.ricevutiOggi = ricevuti; return W.ctx.prossimo(ap); };
  const poi = fra(0.01);
  // il campo è `tipo` (impegni_ricevuti, migrazione 20261005170000); per le serate è 'Team', 'LOS'…
  assert.deepEqual(['Piano Marketing', 'Consulenza PRD', 'LOS', 'Team'].map(tipo => f([], [{ inizio: poi, tipo }], { totale: 1, fatti: 0 }).slice(6)), ['Piano', 'Consulenza', 'LdS', 'Team']);
  assert.equal(f([{ ora: '', tipo: 'Appuntamento', chiuso: false }], [], { totale: 1, fatti: 0 }), 'senza orario');
  assert.equal(f([{ ora: '00:00', tipo: 'Appuntamento', chiuso: false }], [], { totale: 1, fatti: 0 }), 'da chiudere');
  assert.equal(f([], [{ inizio: fra(-0.5), fine: fra(1) }], { totale: 1, fatti: 0 }), 'in corso');
  assert.equal(f([{ ora: '09:00', tipo: 'Appuntamento', chiuso: true }], [], { totale: 1, fatti: 1 }), 'finiti per oggi');
  assert.deepEqual([1, 8, 11, 80, 7, 100].map(W.ctx.al), ['all\'1', 'all\'8', 'all\'11', 'all\'80', 'al 7', 'al 100']);
  assert.deepEqual([1, 8, 25].map(W.ctx.alGiorno), ['Al 1°', 'All\'8', 'Al 25']);
  assert.match(IDX, /:where\(\.rt\) button \{ font: inherit; color: inherit/);   // i colori dei riquadri di prima (Segni Vitali, «Com'è andata oggi?») restano
});
prova('la sera «Com\'è andata oggi?» resta in cima, sopra il cielo', () => {
  const h = mondo({ ora: 21 }).app.innerHTML;
  assert.ok(h.indexOf('o5-sera') > 0 && h.indexOf('o5-sera') < h.indexOf('rt-cielo'));
});
prova('la cometa: ferma alla stella quando l\'obiettivo è superato, assente senza obiettivo; niente NaN', () => {
  const W = mondo();
  for (const [w, h] of [[320, 312], [390, 376], [1240, 392]]) for (const m of [{ k: 'piani', v: 0, t: 1, p: 0 }, { k: 'contatti', v: 19, t: 11, p: 9 }, { k: 'punti', v: null, t: 1800, p: 9 }, { k: 'piani', v: 2, t: null, p: null }, null]) {
    const s = W.ctx.scena(m, m && m.t && m.v ? Math.min(1, m.v / m.t) : 0, 'frase', w, h);
    assert.doesNotMatch(s, /NaN|undefined|Infinity/);
    assert.equal(s.includes('rt-scia'), !!m && m.v != null && m.t != null);
  }
});
prova('agganci: interruttore, script, caratteri nell\'app (niente siti esterni), «Riduci movimento», altre pagine ferme', () => {
  assert.match(PR, /^const ROTTA = true;/m); assert.match(PO, /if \(typeof ROTTA !== 'undefined' && ROTTA\) return disegnaRotta\(\);/);
  assert.match(IDX, /<script src="pagina-oggi\.js[^\n]*\n<script src="pagina-rotta\.js\?v=\d{12}"><\/script>/);
  for (const f of IDX.match(/caratteri\/[\w-]+\.woff2/g)) assert.ok(fs.existsSync(path.join(__dirname, '..', '..', f)), f);
  assert.match(PR, /prefers-reduced-motion: reduce/); assert.match(DASH, /app\.innerHTML = rottaAttesa\(oggi\)/);
});
console.log(`\n${ok} prove superate`);
