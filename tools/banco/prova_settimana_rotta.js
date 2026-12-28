// Prova de «La rotta 2027» in Oggi (Ignazio 28/12/2026): traguardo, settimana, «Da seguire» e prossima mossa; dati e nomi inventati.
// I conti della settimana li fa il database (rotta_settimana, migrazione 20261228210000): qui le parole, l'ordine, gli agganci e la pagina.
// Uso: node tools/banco/prova_settimana_rotta.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const D = require('../../dashboard.js'), A = require('../../agenda.js'), L = require('../../lista.js'), C = require('../../check.js'), M = require('../../mappa.js');
const { Nodo } = require('../design/mini_dom.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const OGGI = '2026-12-18', piano = x => JSON.parse(JSON.stringify(x));
let ok = 0;
const coda = [], prova = (nome, fn) => coda.push([nome, fn]);
const rinnovo = (id, x) => ({ partner_id: 'P' + id, contatto_id: 'c' + id, nome: 'FINTO' + id + ', UNO', scade: '2026-12-31', giorni: 13, file: '2026-12-17', ordinato: false, telefono: null, sentito_il: null, ...x });
const nuovo = (id, x) => ({ ...rinnovo(id), ingresso: '2026-12-06', giorni: 12, ordine: true, lista: false, piano: false, secondo: null, ...x });
const SETT = x => ({ obiettivi: { contatti: 15, piani: 2, colloqui: 3, clienti: 5 }, da: '2026-12-14', a: '2026-12-20', giorno: OGGI, conti: { contatti: 9, risposto: 6, piani: 1, colloqui: 3, clienti: 7 },
  file: { mese: 202612, il: '2026-12-17' }, nuovi: [nuovo(1)], rinnovi: [rinnovo(2, { ordinato: true, telefono: '+390000000002' }), rinnovo(3), rinnovo(4), rinnovo(5, { contatto_id: null })], ...x });

prova('il traguardo: quanto manca, la data del file, mai uno zero al posto di un dato che manca', () => {
  const t = x => { const r = D.traguardo({ vpg: 2400, amway: 1120.4, file: '2026-12-17', gradino: 12, oggi: OGGI, ...x }); return [r.titolo, r.testo, r.sotto].join(' | '); };
  assert.equal(t(), 'Verso il 12% | mancano 1.280 punti questo mese | Dal file Amway del 17 dicembre');
  assert.equal(t({ amway: 2399.5, file: '2026-12-08' }), 'Verso il 12% | manca 1 punto questo mese | Dal file Amway dell\'8 dicembre');
  assert.equal(t({ amway: 2400 }), 'Verso il 12% | punti del mese raggiunti | Dal file Amway del 17 dicembre');
  assert.equal(t({ amway: 0 }), 'Verso il 12% | mancano 2.400 punti questo mese | Dal file Amway del 17 dicembre');
  assert.equal(t({ amway: null, file: null, oggi: '2027-01-02' }), 'Verso il 12% | manca il file Amway di gennaio | ');
  assert.equal(t({ vpg: null }), 'Il traguardo del mese | si sceglie in Obiettivi del mese | ');
  assert.equal(t({ vpg: 100, amway: 40, gradino: null }), 'Verso 100 punti | mancano 60 punti questo mese | Dal file Amway del 17 dicembre');
  assert.deepEqual([2400, 4000, 7000, 10000].map(C.gradinoDaVpg), [12, 15, 18, 21]);   // i gradini del 2027
});
prova('le quattro righe: fatti, obiettivo e quanti ne restano', () => {
  assert.deepEqual(D.righeSettimana(SETT()).map(r => [r.nome, r.v, r.t, r.sotto, r.resta]), [['Contatti provati', 9, 15, '6 hanno risposto', 'ne restano 6'], ['Piani fatti', 1, 2, '', 'ne resta 1'],
    ['Colloqui con i partner', 3, 3, '', 'obiettivo raggiunto'], ['Clienti sentiti', 7, 5, '', '2 in più']]);
  assert.equal(D.righeSettimana(SETT({ conti: { contatti: 1, risposto: 1 } }))[0].sotto, '1 ha risposto');
});
prova('nuovi iscritti: un passo solo, in ordine; le date sono un\'indicazione e passate spariscono; il secondo ordine «non ancora noto»', () => {
  const p = (x, oggi = OGGI) => { const r = D.passoDelNuovo(nuovo(1, x), oggi); return r && r.testo; };
  assert.equal(p({ ordine: false }), 'il primo ordine'); assert.equal(p({}), 'la Lista Start');
  assert.equal(p({ lista: true }), 'il primo Piano, entro il 20 dicembre'); assert.equal(p({ lista: true }, '2026-12-21'), 'il primo Piano');
  assert.equal(p({ lista: true, piano: true }), null); assert.notEqual(D.passoDelNuovo(nuovo(1, { lista: true, piano: true }), OGGI), null);
  assert.equal(p({ lista: true, piano: true, secondo: false }), 'il secondo ordine, entro il 5 gennaio');
  assert.equal(D.passoDelNuovo(nuovo(1, { lista: true, piano: true, secondo: true }), OGGI), null);
  const v = D.daSeguire(SETT({ nuovi: [nuovo(1, { lista: true, piano: true })] }), OGGI);
  assert.match(v.at(-1).perche, /^Nel team da 12 giorni\. Secondo ordine: non ancora noto\.$/); assert.equal(v.at(-1).proponi, false);
});
prova('rinnovi: la frase dice il perché; dopo la scadenza non si dà per scaduto quello che il file non può sapere', () => {
  const f = (g, x, oggi = OGGI) => D.fraseRinnovo(rinnovo(1, { giorni: g, ...x }), oggi);
  assert.equal(f(6), 'Il rinnovo scade tra 6 giorni.'); assert.equal(f(1), 'Il rinnovo scade domani.'); assert.equal(f(0), 'Il rinnovo scade oggi.');
  assert.equal(f(6, { ordinato: true }), 'Il rinnovo scade tra 6 giorni. Quest\'anno ha ordinato.');
  assert.equal(f(-4, { ordinato: true, file: '2026-12-27' }, '2027-01-04'), 'Il rinnovo scadeva il 31 dicembre, dal file Amway del 27 dicembre. Nel 2026 ha ordinato.');
  assert.equal(f(29, { ordinato: true, scade: '2027-01-15' }, '2026-12-17'), 'Il rinnovo scade tra 29 giorni. Quest\'anno ha ordinato.');   // l'anno è quello prima della scadenza
  assert.equal(f(-4, { file: '2027-01-03' }, '2027-01-04'), 'Il rinnovo è scaduto il 31 dicembre.');
});
prova('l\'ordine: nuovi, rinnovi, in fondo chi ha già un contatto questa settimana; si propone solo chi ha la scheda', () => {
  const v = D.daSeguire(SETT({ rinnovi: [rinnovo(2, { sentito_il: '2026-12-14' }), rinnovo(3, { sentito_il: '2026-12-13' }), rinnovo(5, { contatto_id: null })] }), OGGI);
  assert.deepEqual(v.map(x => [x.partner_id, x.proponi]), [['P1', true], ['P3', true], ['P5', false], ['P2', false]]);
  assert.match(v[3].perche, /Contatto già segnato questa settimana/);
  assert.deepEqual(D.daSeguire({ nuovi: [], rinnovi: [], da: '2026-12-14' }, OGGI), []);
});

// ── La pagina ──
const PO = leggi('pagina-oggi.js'), PR = leggi('pagina-rotta.js'), PS = leggi('pagina-settimana-rotta.js'), IDX = leggi('index.html'), DASH = leggi('pagina-dashboard.js');
const SQL = leggi('supabase/migrations/' + fs.readdirSync(path.join(__dirname, '..', '..', 'supabase', 'migrations')).find(f => f.endsWith('_rotta_settimana.sql')));
const riga = (id, cat, x) => ({ id, nome: 'Persona ' + id, categoria: cat, ...x });
async function mondo({ sett = SETT(), offline = false, altro = false, memoria = {}, rio = [], coda: nomi = [riga('A', 'Prospect')], scelte = [], senza = false, stato = { contatti_al_giorno: 5 } } = {}) {
  const app = new Nodo(), vai = [], scritte = [], esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const righe = D.elencoOggi([], rio, [], nomi, scelte, []);
  const ctx = { console, Promise, Date, Intl, Math, JSON, Number, String, Array, Object, Set, Map, setTimeout: f => f(), clearTimeout() {}, app, esc, ic: n => `[${n}]`,
    MB21Agenda: A, MB21Lista: L, MB21Check: C, MB21Dashboard: D, MB21Mappa: M, MB21Coda: { oggiRoma: () => OGGI },
    localStorage: { getItem: k => memoria[k] || null, setItem: (k, v) => { memoria[k] = v; }, removeItem: k => { delete memoria[k]; } },
    ST: { tab: 'oggi', oggi: OGGI, stato, risultato: { coda: [] }, offline, utente: { id: 'io' } }, LV: { vista: 'home' }, LS: {}, AVV: {}, PS: { persone: [] },
    DS: { dati: offline ? null : { giorni: 7, ultimoCheck: null }, checkMesi: offline ? null : [{ mese: '2026-12-01', pm: 2, contatti: 31 }], obiettivi: [{ mese: '2026-12-01', pm: 6, contatti: 45, vpg: 2400, vpg_amway: 1120.4 }] }, CK: { giorni: null },
    visto: () => ({ id: altro ? 'due' : 'io', partner_id: 'P0' }), guardoAltri: () => altro, vediTutti: () => false, eAdmin: () => false, oraRoma: () => 10, ORA_CHECK: 20, dataEstesa: () => 'venerdì 18 dicembre',
    nuovoInAvvio: () => false, percorsoDash: () => null, elencoDiOggi: () => righe, elencoVoci: x => x.join(', '), dashboardTesta: () => '', rigaTelefonoHtml: () => '', percheHtml: () => '', cerchiettoProfilo: () => '',
    versione: () => '', TRAINING_VISIBILE: true, numeroDaChiamare: t => (t && t.startsWith('+') ? t : null), copiatoDi: () => null, mostraToast: t => vai.push(['avviso', t]), vaiLV: (v, x) => vai.push(['lv', v, x || null]),
    apriObiettivi: () => vai.push(['obiettivi']), foglioSegnala() {}, mostraTab: async () => vai.push(['tab', ctx.ST.tab]), apriContattoDa: (id, r) => vai.push(['scheda', id, r]),
    sceltaDa: async (t, voci) => { vai.push(['scelta', t, voci.length]); return voci[1]; }, caricaOggi: async q => { vai.push(['ricarica', q]); return ctx.esitoRicarica; }, SCRITTURE: { ultima: 0 }, allineaAspetta: () => !!ctx.dito,
    supa: { rpc: (n, p) => ({ n, p }) }, dbq: async (cosa, r) => { scritte.push(r); return sett instanceof Error ? { data: null, error: sett } : { data: sett, error: null }; },
    window: { scrollTo() {} }, document: { visibilityState: 'visible', getElementById: id => app.getElementById(id), querySelector: () => null } };
  vm.createContext(ctx);
  ctx.disegnaOggi = () => ctx.disegnaOggiV5();
  vm.runInContext(require('./finti_segni.js').SEGNI + PO + '\n' + PR + '\n' + (senza ? '' : PS) + ';this.O5 = O5; this.RT = RT;' + (senza ? '' : 'this.ST7 = ST7;'), ctx);
  Object.assign(ctx.O5, { di: altro ? 'due' : 'io', giorno: OGGI, appuntamenti: { totale: 0, fatti: 0 }, incontri: [], ricevutiOggi: [], training: { daRipassare: 0, fatteOggi: 0, fila: 0 }, settimana: Array.from({ length: 7 }, (_, i) => ({ giorno: A.spostaGiorno(OGGI, i - 6), n: 1 })) });
  if (!senza) await ctx.caricaSettimana(OGGI);
  ctx.disegnaOggiV5();
  return { ctx, app, vai, memoria, scritte, testo: () => app.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') };
}
prova('Oggi: traguardo, settimana, da seguire; «Contatti provati» nella settimana e «Parlati» nell\'anello del mese, con lo stesso conto', async () => {
  const W = await mondo(), t = W.testo();
  assert.match(t, /Verso il 12% · mancano 1\.280 punti questo mese Dal file Amway del 17 dicembre/);
  assert.match(t, /La tua settimana Cambia obiettivi › Contatti provati 9 su 15 6 hanno risposto ne restano 6 Piani fatti 1 su 2 ne resta 1/);
  assert.match(t, /31 Parlati/); assert.doesNotMatch(t, /Ultimi 7 giorni/);
  assert.match(t, /La cosa che conta adesso Sentire Uno Finto1 › Nel team da 12 giorni\. Prossimo passo: la Lista Start\./);
  assert.match(t, /Da seguire Vedi tutti › Uno Finto2 .*Uno Finto3 .*Uno Finto4 /); assert.doesNotMatch(t, /Finto5/);   // al massimo tre, senza chi è già sopra
  assert.doesNotMatch(t, /undefined|NaN|null/);
  assert.deepEqual(piano(W.scritte), [{ n: 'rotta_settimana', p: { p_utente: 'io', p_giorno: OGGI } }]);   // una lettura sola
});
prova('la prossima mossa resta una: prima ciò che è da chiudere, poi «Da seguire», poi i contatti normali; «Ignora» passa avanti', async () => {
  const R = await mondo({ rio: [riga('R', 'Cliente', { prodotto: 'Prodotto finto' })] });
  for (const k of ['piani', 'contatti', 'iscritti', 'punti']) { R.app.clic(`[data-rt-meta="${k}"]`); assert.doesNotMatch(R.testo(), /Sentire Uno Finto/); }
  assert.match(R.testo(), /Da seguire Vedi tutti › Uno Finto1/);
  const W = await mondo();
  assert.equal((W.app.innerHTML.match(/class="rt-si"/g) || []).length, 1);
  W.app.clic('[data-rt-salta]', 1); assert.match(W.testo(), /Sentire Uno Finto2 › Il rinnovo scade tra 13 giorni\. Quest'anno ha ordinato\. \[telefonate\]Chiama/);
  assert.match(W.testo(), /Da seguire Vedi tutti › Uno Finto1/);
  for (let i = 0; i < 3; i++) W.app.clic('[data-rt-salta]', 1);
  assert.match(W.testo(), /Sentire Persona A/); assert.doesNotMatch(JSON.stringify(W.memoria), /Finto|Persona/i);
  const P = await mondo({ stato: { contatti_al_giorno: 0 }, coda: [] }); assert.match(P.testo(), /Sei in pausa/);
});
prova('una telefonata fissata per oggi a un\'ora viene prima di «Da seguire» e dei contatti normali; senza orario, o rimasta da ieri, no', async () => {
  const tel = x => ({ id: 'T', contatto_id: 'cT', contatti: { nome: 'Finta Telefonata', categoria: 'Prospect' }, modalita: 'Telefonata', inizio: '2026-12-18T12:30:00Z', giorno: OGGI, ritardo: 0, senza_ora: false, ...x });
  const W = await mondo({ scelte: [tel()] });
  for (const k of ['piani', 'contatti', 'iscritti', 'punti']) { W.app.clic(`[data-rt-meta="${k}"]`); assert.match(W.testo(), /La cosa che conta adesso Sentire Finta Telefonata/); }
  assert.match(W.testo(), /Da seguire Vedi tutti › Uno Finto1/);
  W.app.clic('[data-rt-salta]', 1); assert.match(W.testo(), /Sentire Uno Finto1/);
  for (const x of [{ senza_ora: true }, { ritardo: 1 }]) assert.match((await mondo({ scelte: [tel(x)] })).testo(), /Sentire Uno Finto1/);
  assert.doesNotMatch((await mondo({ scelte: [tel()], rio: [riga('R', 'Cliente', { prodotto: 'Prodotto finto' })] })).testo(), /Sentire Finta Telefonata/);
  const p = { scelte: [tel()], sett: { obiettivi: null } }; assert.equal((await mondo(p)).app.innerHTML, (await mondo({ ...p, senza: true })).app.innerHTML);   // gli altri account come prima
});
prova('tornando a Oggi dopo un esito la settimana si rilegge; senza scritture, o per gli altri account, nessuna lettura in più', async () => {
  const W = await mondo(); W.ctx.ST.dashLetta = 100;
  W.ctx.SCRITTURE.ultima = 50; await W.ctx.stTorna(); assert.equal(W.vai.length, 0);
  W.ctx.SCRITTURE.ultima = 150; await W.ctx.stTorna(); assert.deepEqual(piano(W.vai), [['ricarica', true]]);
  // fermata da un dito dopo la lettura (dashLetta nuova): basta disegnare; prima della lettura (dashLetta vecchia): si rilegge, e senza rete ci si ferma
  const attendi = () => new Promise(r => setImmediate(r));
  let disegni = 0; W.ctx.disegnaOggi = () => { disegni++; }; W.vai.length = 0;
  W.ctx.caricaOggi = async () => { W.vai.push('letta'); W.ctx.ST.dashLetta = 200; return false; }; await W.ctx.stTorna(); await attendi(); assert.deepEqual([W.vai.length, disegni], [1, 1]);
  W.ctx.ST.dashLetta = 100; W.vai.length = 0; W.ctx.caricaOggi = async () => { W.vai.push('letta'); if (W.vai.length < 2) return false; W.ctx.ST.dashLetta = 200; }; await W.ctx.stTorna(); await attendi(); assert.deepEqual([W.vai.length, disegni], [2, 1]);
  W.ctx.ST.dashLetta = 100; W.vai.length = 0; W.ctx.caricaOggi = async () => { W.vai.push('letta'); return false; }; await W.ctx.stTorna(); await attendi(); assert.deepEqual([W.vai.length, disegni], [5, 1]);
  const N = await mondo({ sett: { obiettivi: null } }); N.ctx.ST.dashLetta = 100; N.ctx.SCRITTURE.ultima = 150; await N.ctx.stTorna(); assert.equal(N.vai.length, 0);
  assert.match(DASH, /if \(vista === 'home' && typeof stTorna === 'function'\) stTorna\(\);/);
});
prova('un tocco porta alla persona; chi è anche tra i contatti di oggi si apre con i suoi esiti; senza scheda, la Mappa', async () => {
  const W = await mondo();
  W.app.clic('[data-rt="persona"]'); W.app.clic('[data-st-chi]', 0);
  assert.deepEqual(piano(W.vai), [['scheda', 'c1', 'oggi'], ['scheda', 'c2', 'oggi']]);
  W.app.clic('[data-st="tutti"]'); await new Promise(r => setImmediate(r)); assert.deepEqual(piano(W.vai.slice(2)), [['scelta', 'Da seguire', 5], ['scheda', 'c2', 'oggi']]);
  const C1 = await mondo({ coda: [riga('c1', 'Partner'), riga('A', 'Prospect')] });
  C1.app.clic('[data-rt="persona"]'); assert.deepEqual(piano(C1.vai), [['lv', 'persona', { persona: 'coda|c1' }]]);
  const S = await mondo({ sett: SETT({ nuovi: [], rinnovi: [rinnovo(5, { contatto_id: null })] }) });
  assert.doesNotMatch(S.testo(), /Vedi tutti/); S.app.clic('[data-st-chi]', 0); assert.deepEqual(piano(S.vai.at(-1)), ['tab', 'mappa']);
  assert.doesNotMatch((await mondo({ sett: SETT({ nuovi: [], rinnovi: [] }) })).testo(), /Da seguire/);   // nessuno: niente riquadro
});
prova('gli altri account: Oggi identica a prima, anche se la lettura non c\'è ancora o non riesce', async () => {
  const prima = (await mondo({ senza: true })).app.innerHTML;
  assert.equal((await mondo({ sett: { obiettivi: null } })).app.innerHTML, prima);
  assert.equal((await mondo({ sett: new Error('rotta_settimana non c\'è') })).app.innerHTML, prima);
  assert.match(prima, /Ultimi 7 giorni/);
});
prova('Partner Select: solo i numeri della persona scelta, senza cambiare i suoi obiettivi; mai la mia settimana al posto della sua', async () => {
  const W = await mondo({ altro: true, memoria: { mb21_settimana: 'io' } });
  assert.equal(W.scritte[0].p.p_utente, 'due'); assert.match(W.testo(), /9 su 15/); assert.doesNotMatch(W.testo(), /Cambia obiettivi/);
  assert.match((await mondo({ altro: true, sett: { obiettivi: null }, memoria: { mb21_settimana: 'io' } })).testo(), /Ultimi 7 giorni/);
});
prova('senza rete e senza file Amway la pagina lo dice, e non mostra zeri', async () => {
  const memoria = {}; await mondo({ memoria }); assert.deepEqual(memoria.mb21_settimana, 'io');
  const O = await mondo({ offline: true, sett: new Error('rete'), memoria });
  assert.match(O.testo(), /Il traguardo · torna con la rete/); assert.match(O.testo(), /La tua settimana Torna con la rete/); assert.doesNotMatch(O.testo(), /Contatti provati|Da seguire/);
  assert.match((await mondo({ sett: new Error('guasto'), memoria })).testo(), /La tua settimana Ora non si legge/);
  const G = await mondo(); G.ctx.DS.obiettivi[0].vpg_amway = null; G.ctx.disegnaOggiV5(); assert.match(G.testo(), /manca il file Amway di dicembre/);
  await mondo({ memoria, sett: { obiettivi: null } }); assert.equal(memoria.mb21_settimana, undefined);
});
prova('oltre la mezzanotte la pagina aperta si rilegge', async () => {
  const W = await mondo(); W.ctx.stGiornoNuovo(); assert.equal(W.vai.length, 0);
  W.ctx.MB21Coda.oggiRoma = () => '2026-12-21'; W.ctx.stGiornoNuovo(); assert.deepEqual(piano(W.vai), [['ricarica', true]]);
});
prova('la migrazione: solo aggiunte, permessi chiusi, regole del brief', () => {
  const s = SQL.replace(/--[^\n]*/g, '');
  assert.doesNotMatch(s, /\b(alter table public\.(?!obiettivi_settimana)|drop |update |delete from|create or replace|security definer|create trigger)/i);
  assert.match(s, /enable row level security/); assert.match(s, /revoke execute on function public\.rotta_settimana\(uuid, date\) from public, anon/); assert.match(s, /revoke all on public\.obiettivi_settimana from public, anon/);
  assert.match(s, /if v <> io and not public\.is_admin\(\) then raise/); assert.match(s, /from public\.azioni_conti p/); assert.match(s, /esito <> 'c\/Upline'/); assert.match(s, /<> 'Meeting\/Evento'/);
  assert.equal((s.match(/<> 'Archiviato' and c\.eliminato_il is null as viva/g) || []).length, 2); assert.equal((s.match(/k\.id is not null or k\.schede = 0/g) || []).length, 2);   // mai una scheda archiviata
  assert.match(DASH, /typeof caricaSettimana === 'function' \? caricaSettimana\(oggi\) : null/);
  assert.match(IDX, /<script src="pagina-rotta\.js[^\n]*\n<script src="pagina-settimana-rotta\.js\?v=\d{12}"><\/script>/);
});
(async () => { for (const [nome, fn] of coda) { await fn(); ok++; console.log('OK  ' + nome); } console.log(`\n${ok} prove superate`); })().catch(e => { console.error(e); process.exit(1); });
