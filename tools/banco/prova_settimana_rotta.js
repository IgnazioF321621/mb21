// Prova de «La rotta 2027» in Oggi (Ignazio 28/12/2026): traguardo, settimana, «Da seguire» e prossima mossa; dati e nomi inventati.
// I conti della settimana li fa il database (rotta_settimana, migrazione 20261228203626): qui le parole, l'ordine, gli agganci e la pagina.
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
    ['Colloqui con i partner', 3, 3, '', 'obiettivo raggiunto'], ['Clienti da sentire', 7, 5, '', '2 in più']]);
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
prova('rinnovi: la frase dice il perché; passata la scadenza escono da «Da seguire» e dalla card in alto (Ignazio 1/1/2027)', () => {
  const f = (g, x, oggi = OGGI) => D.fraseRinnovo(rinnovo(1, { giorni: g, ...x }), oggi);
  assert.equal(f(6), 'Il rinnovo scade tra 6 giorni.'); assert.equal(f(1), 'Il rinnovo scade domani.'); assert.equal(f(0), 'Il rinnovo scade oggi.');
  assert.equal(f(6, { ordinato: true }), 'Il rinnovo scade tra 6 giorni. Quest\'anno ha ordinato.');
  assert.equal(f(29, { ordinato: true, scade: '2027-01-15' }, '2026-12-17'), 'Il rinnovo scade tra 29 giorni. Quest\'anno ha ordinato.');   // l'anno è quello prima della scadenza
  const v = D.daSeguire(SETT({ rinnovi: [rinnovo(2, { giorni: 0 }), rinnovo(3, { giorni: -1 })] }), OGGI); assert.deepEqual(v.map(x => x.partner_id), ['P1', 'P2']);
  assert.deepEqual(D.daSeguire(SETT({ nuovi: [], rinnovi: [rinnovo(3, { giorni: -1, ordinato: true })] }), '2027-01-01'), []);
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
async function mondo({ sett = SETT(), offline = false, altro = false, memoria = {}, rio = [], coda: nomi = [riga('A', 'Prospect')], scelte = [], conf = [], senza = false, stato = { contatti_al_giorno: 5 } } = {}) {
  const app = new Nodo(), vai = [], scritte = [], esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const righe = D.elencoOggi(conf, rio, [], nomi, scelte, []);
  const ctx = { console, Promise, Date, Intl, Math, JSON, Number, String, Array, Object, Set, Map, setTimeout: f => f(), clearTimeout() {}, app, esc, ic: n => `[${n}]`,
    MB21Agenda: A, MB21Lista: L, MB21Check: C, MB21Dashboard: D, MB21Mappa: M, MB21Coda: { oggiRoma: () => OGGI },
    localStorage: { getItem: k => memoria[k] || null, setItem: (k, v) => { memoria[k] = v; }, removeItem: k => { delete memoria[k]; } },
    ST: { tab: 'oggi', oggi: OGGI, stato, risultato: { coda: [] }, offline, utente: { id: 'io' } }, LV: { vista: 'home' }, LS: {}, AVV: {}, PS: { persone: [] },
    DS: { dati: offline ? null : { giorni: 7, ultimoCheck: null }, checkMesi: offline ? null : [{ mese: '2026-12-01', pm: 2, contatti: 31 }], obiettivi: [{ mese: '2026-12-01', pm: 6, contatti: 45, vpg: 2400, vpg_amway: 1120.4 }] }, CK: { giorni: null },
    visto: () => ({ id: altro ? 'due' : 'io', partner_id: 'P0' }), aNome: () => (altro ? ' · Finta Due' : ''), guardoAltri: () => altro, guardoUno: () => altro, mentreGuardo: () => altro, chiediRicevuti: () => ({ data: [], error: null }), vediTutti: () => false, eAdmin: () => false, oraRoma: () => 10, ORA_CHECK: 20, dataEstesa: () => 'venerdì 18 dicembre',
    nuovoInAvvio: () => false, percorsoDash: () => null, elencoDiOggi: () => righe, elencoVoci: x => x.join(', '), dashboardTesta: () => '', rigaTelefonoHtml: () => '', percheHtml: () => '', cerchiettoProfilo: () => '',
    versione: () => '', TRAINING_VISIBILE: true, numeroDaChiamare: t => (t && t.startsWith('+') ? t : null), copiatoDi: () => null, mostraToast: t => vai.push(['avviso', t]), vaiLV: (v, x) => vai.push(['lv', v, x || null]),
    apriObiettivi: () => vai.push(['obiettivi']), foglioSegnala() {}, mostraTab: async () => vai.push(['tab', ctx.ST.tab]), apriContattoDa: (id, r) => vai.push(['scheda', id, r]),
    sceltaDa: async (t, voci) => { vai.push(['scelta', t, voci.length]); return voci[1]; }, caricaOggi: async q => { vai.push(['ricarica', q]); return ctx.esitoRicarica; }, SCRITTURE: { ultima: 0 }, sottoOggi: x => x.targhetta || '', allineaAspetta: () => !!ctx.dito,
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
  assert.match(t, /Chi sentire adesso Sentire Uno Finto1 › Nel team da 12 giorni\. Prossimo passo: la Lista Start\./);
  assert.match(t, /Da seguire Vedi tutti › Nuovi iscritti e partner con il rinnovo in scadenza Uno Finto2 .*Uno Finto3 .*Uno Finto4 /); assert.doesNotMatch(t, /Finto5/);   // al massimo tre, senza chi è già sopra
  assert.doesNotMatch(t, /undefined|NaN|null/);
  assert.deepEqual(piano(W.scritte), [{ n: 'rotta_settimana', p: { p_utente: 'io', p_giorno: OGGI } }]);   // una lettura sola
});
prova('la prossima mossa resta una: prima ciò che è da chiudere, poi «Da seguire», poi i contatti normali; «Ignora» passa avanti', async () => {
  // «in alto non deve uscire» un altro nome finché c'è qualcuno da seguire: né un riordino, né un contatto fermo; con ogni obiettivo del mese toccato
  const R = await mondo({ rio: [riga('R', 'Cliente', { prodotto: 'Prodotto finto' })] });
  for (const k of ['piani', 'contatti', 'iscritti', 'punti']) { R.app.clic(`[data-rt-meta="${k}"]`); assert.match(R.testo(), /Chi sentire adesso Sentire Uno Finto1/); }
  // davanti solo ciò che ha un'ora: una conferma, un «Richiamare» di oggi
  assert.match((await mondo({ conf: [riga('K', 'Prospect', { quando: '2026-12-18T18:30:00Z', inizio: '2026-12-18T18:30:00Z' })] })).testo(), /Chi sentire adesso Confermare con Persona K/);
  assert.match((await mondo({ coda: [riga('H', 'Prospect', { richiamo: '17:00' })] })).testo(), /Chi sentire adesso Richiamare Persona H/);
  const W = await mondo();
  assert.equal((W.app.innerHTML.match(/class="rt-si"/g) || []).length, 1);
  W.app.clic('[data-rt-salta]', 1); assert.match(W.testo(), /Sentire Uno Finto2 › Il rinnovo scade tra 13 giorni\. Quest'anno ha ordinato\. \[telefonate\]Chiama/);
  assert.match(W.testo(), /Da seguire Vedi tutti › Nuovi iscritti e partner con il rinnovo in scadenza Uno Finto1/);
  for (let i = 0; i < 3; i++) W.app.clic('[data-rt-salta]', 1);
  assert.match(W.testo(), /Sentire Persona A/); assert.doesNotMatch(JSON.stringify(W.memoria), /Finto|Persona/i);
  const P = await mondo({ stato: { contatti_al_giorno: 0 }, coda: [] }); assert.match(P.testo(), /Sei in pausa/);
});
prova('finiti i rinnovi, in alto passano i clienti della settimana col loro motivo; prima i nuovi iscritti, dopo i contatti normali', async () => {
  const scaduti = [rinnovo(2, { giorni: -1 }), rinnovo(3, { giorni: -1 })], cl = [{ contatto_id: 'k1', nome: 'Finta Uno', telefono: '+390000000001', sotto: 'Ha solo Home: possibile un secondo prodotto.' }, { contatto_id: 'k2', nome: 'Finta Due', telefono: null, sotto: '' }];
  const con = async o => { const W = await mondo(o); W.ctx.ST7.clienti = cl; W.ctx.disegnaOggiV5(); return W; };
  const W = await con({ sett: SETT({ nuovi: [], rinnovi: scaduti }) });
  for (const k of ['piani', 'contatti', 'iscritti', 'punti']) { W.app.clic(`[data-rt-meta="${k}"]`); assert.match(W.testo(), /Chi sentire adesso Sentire Finta Uno › Da sentire questa settimana\. Ha solo Home: possibile un secondo prodotto\. \[telefonate\]Chiama/); }
  assert.doesNotMatch(W.testo(), /Da seguire|rinnovo|Finto/);
  W.app.clic('[data-rt-salta]', 1); assert.match(W.testo(), /Sentire Finta Due › Da sentire questa settimana\. Apri la scheda/); W.app.clic('[data-rt-salta]', 1); assert.match(W.testo(), /Sentire Persona A/);
  const N = await con({ sett: SETT({ rinnovi: scaduti }) }); assert.match(N.testo(), /Chi sentire adesso Sentire Uno Finto1/); assert.doesNotMatch(N.testo(), /Da seguire/);
  N.app.clic('[data-rt-salta]', 1); assert.match(N.testo(), /Sentire Finta Uno/); assert.match(N.testo(), /Da seguire I nuovi iscritti dei primi 30 giorni Uno Finto1/);
  assert.match((await con({ sett: SETT({ nuovi: [], rinnovi: [] }), coda: [riga('H', 'Prospect', { richiamo: '17:00' })] })).testo(), /Chi sentire adesso Richiamare Persona H/);
});
prova('i clienti per la card: telefono dalla scheda, fuori chi ha già un tentativo di questa settimana; a obiettivo raggiunto nessuna lettura', async () => {
  const W = await mondo(), chieste = [], q = (t, data) => { const c = {}; for (const k of ['select', 'in', 'eq', 'not', 'gte']) c[k] = (...a) => (chieste.push([t, k, ...a]), c); return Object.assign(c, { data, error: null }); };
  W.ctx.supa.from = t => q(t, t === 'contatti' ? [{ id: 'k1', telefono: '+390000000001' }, { id: 'k2', telefono: '+390000000002' }] : [{ contatto_id: 'k2' }]);
  W.ctx.supa.rpc = () => q('rpc', { voci: ['k1', 'k2'].map(id => ({ contatto_id: id, nome: 'Finta ' + id, motivo: 'linea', cosa: 'Home' })) }); W.ctx.dbq = async (_, r) => r;
  W.ctx.ST7.clienti = [{ contatto_id: 'k9' }]; await W.ctx.stCaricaClienti('io'); assert.deepEqual([chieste, piano(W.ctx.ST7.clienti)], [[], []]);   // 7 su 5: già fatto, e in alto non resta nessuno
  W.ctx.ST7.dati.conti.clienti = 1; await W.ctx.stCaricaClienti('io');
  assert.deepEqual(piano(W.ctx.ST7.clienti), [{ contatto_id: 'k1', nome: 'Finta k1', telefono: '+390000000001', sotto: 'Ha solo Home: possibile un secondo prodotto.' }]);
  // «Togli» a foglio già chiuso, con la rilettura che non riesce: la persona sparisce comunque dalla card
  const b = { dataset: { stVia: 'togli', chi: 'k1' } }, box = { querySelectorAll: q0 => (q0 === '[data-st-via]' ? [b] : []) }; let letti = 0;
  Object.assign(W.ctx, { dbqAvvisa: async () => ({ error: null }) }); W.ctx.supa.from = () => ({ upsert: () => ({}) }); W.ctx.supa.rpc = () => { letti++; throw new Error('rete'); };
  W.ctx.stCollegaProposti({ isConnected: false, querySelector: () => box }, 'io'); await b.onclick(); assert.deepEqual(piano(W.ctx.ST7.clienti), []); assert.equal(letti, 1); assert.doesNotMatch(W.testo(), /Finta k1/);
  assert.ok(chieste.some(x => x.join() === 'azioni,eq,user_id,io') && chieste.some(x => x.join() === 'azioni,gte,esito_il,2026-12-14'));
});
prova('una telefonata fissata per oggi a un\'ora viene prima di «Da seguire» e dei contatti normali; senza orario, o rimasta da ieri, no', async () => {
  const tel = x => ({ id: 'T', contatto_id: 'cT', contatti: { nome: 'Finta Telefonata', categoria: 'Prospect' }, modalita: 'Telefonata', inizio: '2026-12-18T12:30:00Z', giorno: OGGI, ritardo: 0, senza_ora: false, ...x });
  const W = await mondo({ scelte: [tel()] });
  for (const k of ['piani', 'contatti', 'iscritti', 'punti']) { W.app.clic(`[data-rt-meta="${k}"]`); assert.match(W.testo(), /Chi sentire adesso Sentire Finta Telefonata/); }
  assert.match(W.testo(), /Da seguire Vedi tutti › Nuovi iscritti e partner con il rinnovo in scadenza Uno Finto1/);
  W.app.clic('[data-rt-salta]', 1); assert.match(W.testo(), /Sentire Uno Finto1/);
  for (const x of [{ senza_ora: true }, { ritardo: 1 }]) assert.match((await mondo({ scelte: [tel(x)] })).testo(), /Sentire Uno Finto1/);
  assert.match((await mondo({ scelte: [tel()], rio: [riga('R', 'Cliente', { prodotto: 'Prodotto finto' })] })).testo(), /Sentire Finta Telefonata/);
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
// Le stesse azioni finte con cui è stata provata rotta_settimana() su Postgres: contatti 2 (1 risposto), Piani 1, colloqui 1, clienti 1
prova('chi c\'è dentro alle quattro righe: le stesse regole dei conti del database, una riga per persona, ognuna i suoi nomi', async () => {
  const a = (contatto_id, categoria, tipo_azione, esito, quando, x) => ({ id: 'a' + contatto_id + quando, contatto_id, categoria, tipo_azione, modalita: 'T', esito, esito_il: tipo_azione === 'Contatto' ? quando.slice(0, 10) : null, inizio: quando, contatti: { nome: 'Finto ' + contatto_id }, ...x });
  const M7 = '2026-12-16T10:00:00Z', dati = [a('p1', 'Prospect', 'Contatto', 'No Risposta', M7), a('p2', null, 'Contatto', 'Richiamare', M7), a('p3', 'Prospect', 'Contatto', 'Richiamare', M7, { esito_il: '2026-12-13' }), a('p4', 'Prospect', 'Contatto', 'PM Fissato', M7, { esito_il: null }),
    a('c1', 'Cliente', 'Contatto', 'Ordine', M7), a('c1', 'Cliente', 'Consulenza PRD', 'Vendita', M7), a('c2', 'Cliente', 'Contatto', 'No Risposta', M7),
    a('t1', 'Partner', 'Appuntamento', 'Motivazione', '2026-12-13T23:30:00Z'), a('t1', 'Partner', 'Appuntamento', 'RolePlay', M7), a('t2', 'Partner', 'Appuntamento', 'Rimandato', M7), a('t3', 'Partner', 'Appuntamento', 'c/Upline', M7),
    a('t4', 'Partner', 'Appuntamento', 'Motivazione', M7, { su_cosa: ['c/Upline'] }), a('t5', 'Partner', 'Appuntamento', 'Incontro N21', M7, { modalita: 'Meeting/Evento' }), a('t6', 'Partner', 'Appuntamento', 'Telefonate', '2026-12-20T23:30:00Z'),
    a('q1', 'Prospect', 'Piano Marketing', 'Presentazione', M7), a('q2', 'Prospect', 'Piano Marketing', 'No Show', M7), a('t7', 'Partner', 'Contatto', 'Richiamare', M7),
    a('q3', 'Prospect', 'Piano Marketing', null, '2026-12-19T18:30:00Z'), a('t8', 'Partner', 'Appuntamento', null, '2026-12-20T09:00:00Z')];
  const v = (k, oggi = OGGI) => D.vociSettimana(k, dati, { da: '2026-12-14', a: '2026-12-20', oggi, giornoDi: x => A.partiRoma(x).giorno }), chi = x => x.map(y => y.contatto_id);
  assert.deepEqual(['contatti', 'piani', 'colloqui', 'clienti'].map(k => chi(v(k).fatti)), [['p1', 'p2'], ['q1'], ['t1'], ['c1']]);
  assert.deepEqual([v('colloqui').fatti[0].volte, v('clienti').fatti[0].volte], [2, 2]);
  assert.deepEqual(['contatti', 'piani', 'colloqui', 'clienti'].map(k => chi(v(k).fissati)), [[], ['q3'], ['t8'], []]);
  // il foglio: quattro elenchi diversi; il riordino sta solo tra i clienti
  const W = await mondo({ rio: [riga('R', 'Cliente', { contatto_id: 'cR' })], coda: [riga('A', 'Prospect'), riga('B', 'Partner')] });
  const tel = (c, inizio, x) => ({ contatto_id: c, inizio, esito: null, note: 'Riordino · Prodotto finto', contatti: { nome: 'Persona ' + c }, ...x });   // oggi = 18/12: i 90 giorni finiscono il 18/3
  const P = [tel('cR', '2027-01-10T09:00:00Z'), tel('cT', '2027-03-18T09:00:00Z', { esito: 'Riordino', note: null }), tel('cS', '2027-01-12T09:00:00Z', { note: null }), tel('cU', '2027-03-19T09:00:00Z'), tel('cS', '2027-05-01T09:00:00Z'), tel('cV', '2027-06-01T09:00:00Z'), tel('cZ', '2027-07-01T09:00:00Z')];
  const g = k => piano(W.ctx.stElenchi(k, dati, W.ctx.ST7.dati, P)).map(([t, voci]) => [t, voci.map(x => x.nome)]);
  assert.deepEqual(g('contatti'), [['Già contati questa settimana', ['Finto p1', 'Finto p2']], ['Da sentire oggi', ['Persona A']]]);
  assert.deepEqual(g('piani'), [['Già contati questa settimana', ['Finto q1']], ['In agenda questa settimana', ['Finto q3']]]);
  assert.deepEqual(g('colloqui'), [['Già contati questa settimana', ['Finto t1']], ['In agenda questa settimana', ['Finto t8']], ['Partner da seguire', ['Uno Finto1', 'Uno Finto2', 'Uno Finto3', 'Uno Finto4']]]);
  // clienti: da oggi ai 90 giorni in ordine di data, una volta sola; se sono meno di 5 si arriva a 5; in fondo i già sentiti
  assert.deepEqual(g('clienti'), [['In agenda nei prossimi 90 giorni', ['Persona R', 'Persona cS', 'Persona cT']], ['In agenda più avanti', ['Persona cU', 'Persona cV']], ['Già sentiti questa settimana', ['Finto c1']]]);
  assert.deepEqual(piano(W.ctx.stElenchi('clienti', dati, W.ctx.ST7.dati, P)[0][1].map(x => x.sotto)), ['oggi · Riordino', '12/01/2027 · telefonata', '18/03/2027 · Riordino']);
  assert.match(W.ctx.stElenchi('clienti', dati, W.ctx.ST7.dati, null)[0][2], /ora non si leggono/); assert.equal(W.ctx.stElenchi('clienti', dati, W.ctx.ST7.dati, null)[0][1].length, 1);
  assert.match(W.ctx.stElenchi('clienti', dati, W.ctx.ST7.dati, null)[1][2], /prossimi ora non si leggono/);   // un nome solo non deve sembrare l'elenco completo
  const sei = D.clientiDaSentire([1, 2, 3, 4, 5, 6].map(n => ({ contatto: 'x' + n, giorno: '2027-01-0' + n })), '2027-03-18'); assert.deepEqual([sei.vicini.length, sei.poi.length], [6, 0]);
  assert.match(W.ctx.stElenchi('piani', null, W.ctx.ST7.dati)[0][2], /ora non si leggono/);   // senza rete non dice «nessuno»
  assert.equal((W.app.innerHTML.match(/data-st-riga=/g) || []).length, 4); assert.doesNotMatch(W.app.innerHTML.split('rt-sett')[1].split('rt-seg')[0], /data-o5/);
});
prova('riordini: una persona sta una volta sola, con il prodotto della telefonata che si chiude; chiusa la prima, l\'altra torna', () => {
  const az = (id, contatto_id, x) => ({ prodotto: 'Prodotto A', riordino: '2026-12-20', azione: { id, contatto_id, inizio: '2026-12-18T09:00:00Z', completata: false, esito: null }, ...x }), l = [az('1', 'x'), az('2', 'x', { prodotto: 'Prodotto A · Prodotto B' }), az('3', 'y')];
  assert.deepEqual(A.riordiniDaSentire(l, OGGI).map(x => [x.id, x.prodotto]), [['1', 'Prodotto A'], ['3', 'Prodotto A']]);
  l[0].azione.completata = true; assert.deepEqual(A.riordiniDaSentire(l, OGGI).map(x => x.id), ['2', '3']);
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
prova('Partner Select: la settimana della persona scelta, come la vede lei; mai la mia settimana al posto della sua', async () => {
  const W = await mondo({ altro: true, memoria: { mb21_settimana: 'io' } });
  assert.equal(W.scritte[0].p.p_utente, 'due'); assert.match(W.testo(), /9 su 15/); assert.match(W.testo(), /Cambia obiettivi/);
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
// ── Piano vendite (Ignazio 28/12/2026): il mese e i 5 clienti ──
const SQLC = leggi('supabase/migrations/' + fs.readdirSync(path.join(__dirname, '..', '..', 'supabase', 'migrations')).find(f => f.endsWith('_clienti_settimana.sql')));
prova('i 5 clienti: ognuno con il motivo in parole; mai più di 5; chi è già sentito toglie un posto; senza dati lo dice', () => {
  const x = (motivo, giorno, cosa) => ({ contatto_id: motivo, nome: motivo, motivo, giorno, cosa }), frasi = (l, o) => D.clientiProposti(l, { quanti: 5, sentiti: 0, oggi: OGGI, ...o }).map(v => v.sotto);
  assert.deepEqual(frasi([x('riordino', '2026-12-30', 'Filtro finto'), x('riordino', '2026-12-08', 'Filtro finto'), x('comeva', '2026-11-24', 'Filtro finto'), x('linea', null, 'eSpring'), x('silenzio', '2026-08-10')]),
    ['Il riordino è tra 12 giorni: Filtro finto.', 'Il riordino era previsto 10 giorni fa: Filtro finto.', 'Ha il prodotto da 24 giorni: «Come ti trovi?»', 'Ha solo eSpring: possibile un secondo prodotto.', 'Non vi sentite da 4 mesi.']);
  assert.deepEqual(frasi([x('silenzio', null), x('silenzio', '2023-12-01'), x('interesse', null, 'eSpring'), x('nopiano', '2026-06-15'), x('riordino', '2026-12-19', 'Filtro finto')]),
    ['Nessun contatto segnato finora.', 'Non vi sentite da 3 anni.', 'Non è ancora cliente. Interesse segnato nella scheda: eSpring.', 'Ha detto no al Piano 6 mesi fa: possibile proporre un prodotto.', 'Il riordino è domani: Filtro finto.']);
  const sei = Array(6).fill(x('linea', null, 'Home')); assert.deepEqual([[5, 0], [8, 0], [3, 0], [5, 2], [5, 7]].map(([quanti, sentiti]) => frasi(sei, { quanti, sentiti }).length), [5, 5, 3, 3, 0]);
});
prova('i 5 clienti nel foglio: tre tasti per persona, i messi da parte si rimettono; guardando un altro i tasti ci sono, e non scrivono', async () => {
  const p = { voci: [{ contatto_id: 'k1', nome: 'Finta Uno', motivo: 'linea', cosa: 'Home', giorno: null }], da_parte: [{ contatto_id: 'k2', nome: 'Finta Due', fino: '2027-01-17' }, { contatto_id: 'k3', nome: 'Finta Tre', fino: null }] };
  const W = await mondo(); W.ctx.ST7.dati.conti.clienti = 0; const h = W.ctx.stPropostiHtml(p);
  assert.match(h, /Ancora da sentire questa settimana/); assert.equal((h.match(/data-st-via="(altro|avanti|togli)" data-chi="k1"/g) || []).length, 3); assert.equal((h.match(/data-st-via="rimetti"/g) || []).length, 2);
  assert.match(h, /Torna dal 17\/01\/2027/); assert.match(h, /Tolto dalle proposte/); assert.match(W.ctx.stPropostiHtml(null), /ora non si leggono/); assert.match(W.ctx.stPropostiHtml({ voci: [] }), /Nessun altro da proporre/);
  assert.deepEqual(['altro', 'avanti', 'togli'].map(k => vm.runInContext(`ST_DA_PARTE.${k}[1]()`, W.ctx)), ['2026-12-21', '2027-01-17', null]);
  const X = await mondo({ altro: true }); assert.match(X.ctx.stPropostiHtml(p), /data-st-via/); assert.match(PS, /\[data-st-via\]'\)\.forEach\(b => \{ b\.onclick = async \(\) => \{\n    if \(mentreGuardo\(\)\) return;/);
});
prova('le vendite del mese: lo stesso numero della pagina Vendite, di chi si guarda; senza obiettivo si propone di sceglierlo', async () => {
  const W = await mondo(); assert.match(W.testo(), /Le vendite di dicembre Quanto resta a te ora non si legge/);   // mai uno zero al posto di un dato che manca
  const con = v => { W.ctx.ST7.vendite = v; W.ctx.disegnaOggiV5(); return W.testo(); };
  assert.match(con({ resta: 180.4, su: 240 }), /Cambia obiettivo › Quanto resta a te 180,40 € su 240 € sconti già tolti mancano 59,60 €/);
  assert.match(con({ resta: 1489.75, su: 2500 }), /1\.489,75 € su 2\.500 € sconti già tolti mancano 1\.010,25 €/);
  assert.match(con({ resta: 320, su: 240 }), /obiettivo raggiunto/); assert.match(con({ resta: 0, su: null }), /Scegli obiettivo › Quanto resta a te 0 € sconti già tolti Da seguire/); assert.match(con({ resta: -20, su: 240 }), /-20 € su 240 € sconti già tolti mancano 260 €/);
  const righe = [{ data: '2026-12-02', conta_il: '2026-12-02', provvigione: 50, guadagno_netto: 40.5 }, { data: '2026-12-10', conta_il: null, consegna: '2027-03-01', provvigione: 50, guadagno_netto: 10 }], chieste = [];
  const q = (t, data) => { const c = { select: () => c, eq: (k, v) => (chieste.push([t, k, v]), c), gte: () => c, lt: () => c, maybeSingle: () => c, data, error: null }; return c; };
  W.ctx.supa.from = t => q(t, t === 'vendite_conti' ? righe : { rimasti_mese: 240 }); W.ctx.dbq = async (_, r) => r;
  await W.ctx.stCaricaVendite('io', OGGI); assert.deepEqual(piano(W.ctx.ST7.vendite), { resta: 50.5, su: 240 }); assert.equal(L.provvigioniMese(righe, '2026-12-01').totali.netto, 50.5);
  assert.ok(chieste.every(x => x[1] === 'user_id' && x[2] === 'io'));
  assert.match((await mondo({ altro: true })).testo(), /Le vendite di/);
  assert.equal(W.ctx.stMio(), true); assert.equal((await mondo({ sett: { obiettivi: null } })).ctx.stMio(), false);
});
prova('lo sconto che toglie più di un quarto della provvigione si vede; un quarto giusto no; pagata sul sito mai', () => {
  const k = (netto, costo = 200) => ({ costo, provvigione: 40, netto });
  assert.deepEqual([L.scontoAlto(k(29), 11), L.scontoAlto(k(30), 10), L.scontoAlto(k(-5), 45), L.scontoAlto(k(10), 0), L.scontoAlto(k(10, null), 30), L.scontoAlto(null, 30), L.scontoAlto(k(-40), 3)], [true, false, true, false, false, false, false]);
  assert.match(leggi('pagina-vendite.js'), /scontoAlto\(k, s0\) && typeof stMio === 'function' && stMio\(\)/);
});
prova('la migrazione dei clienti: solo aggiunte, permessi chiusi, niente vendita a chi è delicato', () => {
  const s = SQLC.replace(/--[^\n]*/g, '');
  assert.doesNotMatch(s, /\b(alter table public\.(?!clienti_da_parte|obiettivi_settimana)|drop |update public|delete from|create or replace|security definer|create trigger)/i);
  assert.match(s, /enable row level security/); assert.match(s, /revoke execute on function public\.clienti_settimana\(uuid\) from public, anon/); assert.match(s, /revoke all on public\.clienti_da_parte from public, anon/);
  for (const m of ['riordino', 'linea', 'interesse', 'nopiano']) assert.match(s, new RegExp(`'${m}'[\\s\\S]*?not l\\.delicato`));
});
// ── Piano vendite, secondo giro (Ignazio 29/12/2026): promozione del mese e consegne ──
prova('pagati e da consegnare: di ogni mese, in ordine di data; da 15 giorni in giù si accende; senza «Ordine fatto» e passata = da confermare', () => {
  const v = (id, consegna, x) => ({ contatto_id: id, prodotto: 'Prodotto finto', consegna, ordinata_il: null, contatti: { nome: 'Finta ' + id }, ...x });
  const l = D.consegne([v('d', '2027-03-15'), v('b', '2027-01-02'), v('c', '2027-01-03'), v('a', '2026-12-19'), v('no', '2026-12-20', { ordinata_il: '2026-12-10' }), v('sub', null)], OGGI);
  assert.deepEqual(l.map(x => [x.contatto, x.quando, x.acceso]), [['a', 'Domani', true], ['b', 'Tra 15 giorni', true], ['c', 'Tra 16 giorni', false], ['d', 'Tra 87 giorni', false]]);
  assert.equal(l[0].sotto, 'Prodotto finto · consegna il 19 dicembre'); assert.equal(l[3].sotto, 'Prodotto finto · consegna il 15 marzo 2027');
  assert.equal(D.fraseConsegne(l), 'La prima consegna è domani'); assert.equal(D.fraseConsegne(D.consegne([v('z', '2026-12-30')], OGGI)), 'La consegna è tra 12 giorni');
  const t = D.consegne([v('p', '2026-12-10'), v('b', '2027-01-02')], OGGI); assert.deepEqual([t[0].quando, t[0].acceso, D.fraseConsegne(t)], ['Da confermare', true, '1 da confermare']);
});
prova('la promozione: scadenza a parole, avviso prima di copiare se è passata o manca, il nome della persona nel messaggio', () => {
  const p = scade => D.promozione({ scade }, OGGI);
  assert.deepEqual([p('2026-12-31'), p(OGGI), p('2027-01-08')].map(x => [x.stato, x.ferma]), [['fino al 31 dicembre', null], ['fino al 18 dicembre', null], ["fino all'8 gennaio 2027", null]]);
  assert.deepEqual([p('2026-12-17').stato, p(null).stato], ['scaduta il 17 dicembre', 'senza scadenza']); assert.match(p('2026-12-17').ferma, /è scaduta il 17 dicembre/); assert.match(p(null).ferma, /non è scritta/);
  assert.equal(D.messaggioPer('Ciao [nome], [Nome]!', ' Finta  Persona'), 'Ciao Finta, Finta!');
});
prova('in Oggi le due righe di chi si guarda; non lette o senza consegne, la riga non c\'è; nessun testo resta sul telefono', async () => {
  const W = await mondo(); assert.doesNotMatch(W.testo(), /Promozione del mese|da consegnare/);
  W.ctx.ST7.promo = { riga: null }; W.ctx.ST7.consegne = []; W.ctx.disegnaOggiV5(); assert.match(W.testo(), /Promozione del mese Da scrivere/); assert.doesNotMatch(W.testo(), /da consegnare/);
  W.ctx.ST7.promo = { riga: { titolo: 'Titolo <finto>', scade: '2026-12-31', messaggio: 'Ciao [nome]' } }; W.ctx.ST7.consegne = D.consegne([{ contatto_id: 'c', prodotto: 'P', consegna: '2026-12-30', contatti: { nome: 'Finta' } }], OGGI); W.ctx.disegnaOggiV5();
  assert.match(W.testo(), /Promozione del mese Titolo &lt;finto&gt; · fino al 31 dicembre › Pagati, da consegnare: 1 La consegna è tra 12 giorni/); assert.doesNotMatch(JSON.stringify(W.memoria), /finto/);
  const A2 = await mondo({ altro: true }), chieste = []; A2.ctx.supa.from = t => { chieste.push(t); throw new Error('no'); }; await A2.ctx.stCaricaPromo('due'); assert.equal(chieste[0], 'promozione_mese'); assert.doesNotMatch(A2.testo(), /Promozione/);
  // chi ha un momento delicato non si propone; se non si legge, nessuno
  W.ctx.supa.from = () => ({ select: () => ({ in: () => ({ data: [{ id: 'a', quello_che_so: { delicato: true } }, { id: 'b', quello_che_so: null }], error: null }) }) }); W.ctx.dbq = async (_, r) => r;
  assert.deepEqual([...await W.ctx.stDelicati(['a', 'b'])], ['a']); W.ctx.dbq = async () => ({ data: null, error: {} }); assert.equal(await W.ctx.stDelicati(['a']), null);
});
prova('la migrazione della promozione: una tabella, ognuno la sua riga; nel codice niente che invii', () => {
  const s = leggi('supabase/migrations/20261229045740_promozione_mese.sql').replace(/--[^\n]*/g, '');
  assert.doesNotMatch(s, /\b(drop |update public|delete from|security definer|is_admin|create or replace)/i); assert.match(s, /enable row level security/); assert.match(s, /revoke all on public\.promozione_mese from public, anon/);
  const f = PS.slice(PS.indexOf('async function stFoglioPromo'), PS.indexOf('function stFoglioConsegne')); assert.doesNotMatch(f, /wa\.me|sms:|linkWhatsApp|apriFuori|functions\.invoke/);
});
// ── Il riepilogo della domenica e la prima vendita del lunedì (Ignazio 29/12/2026) ──
prova('il riepilogo: le vendite pagate da lunedì a domenica, anche a cavallo di due mesi', async () => {
  const v = (data, p, s) => ({ data, conta_il: null, provvigione: p, sconto: s, guadagno_netto: p - s });
  assert.deepEqual(D.riepilogoVendite([v('2026-12-13', 9, 0), v('2026-12-14', 60, 20), v('2026-12-20', 100, 0), v('2026-12-21', 9, 0)], '2026-12-14', '2026-12-20'), { ordini: 2, resta: 140, sconti: 20, provvigione: 160 });
  assert.deepEqual(D.riepilogoVendite(null, 'a', 'b'), { ordini: 0, resta: 0, sconti: 0, provvigione: 0 });
  const W = await mondo(); assert.doesNotMatch(W.testo(), /riepilogo della settimana/); W.ctx.ST7.riepilogo = { da: '2026-12-07', ordini: 2, resta: 140, sconti: 20, provvigione: 160 }; W.ctx.disegnaOggiV5(); assert.match(W.testo(), /Ordini 2 vendite della settimana 7 - 13 dic Rimasto/);
  W.ctx.ST7.riepilogo.da = '2026-12-14'; W.ctx.disegnaOggiV5(); assert.match(W.testo(), /Il riepilogo della settimana Ordini 2 vendite da lunedì a oggi Rimasto a te 140 € sconti già tolti Sconti fatti 20 € su 160 € di provvigione Qual è la prima vendita da seguire domani\?/);
  W.ctx.ST7.prima = { giorno: '2026-12-19', contatto_id: 'z', nome: 'Finta <b>', sotto: '' }; W.ctx.disegnaOggiV5(); assert.match(W.testo(), /Domani: Finta &lt;b&gt; La prima vendita da seguire/); assert.doesNotMatch(W.testo(), /Sentire Finta/);   // esce solo il giorno dopo
  const chieste = [], q = (t, data) => { const c = { select: () => c, eq: () => c, gte: (k, x) => (chieste.push(x), c), lt: () => c, maybeSingle: () => c, data, error: null }; return c; };
  let ob = {}; W.ctx.supa.from = t => q(t, t === 'vendite_conti' ? [v('2026-12-27', 30, 0), v('2026-12-28', 50, 5)] : ob); W.ctx.dbq = async (_, r) => r; Object.assign(W.ctx.ST7.dati, { da: '2026-12-28', a: '2027-01-03' });
  await W.ctx.stCaricaVendite('io', '2027-01-03'); const visto = async (oggi, il) => { W.ctx.ST7.riepilogo = null; ob = { prima_vendita_il: il }; await W.ctx.stCaricaVendite('io', oggi); return W.ctx.ST7.riepilogo && [W.ctx.ST7.riepilogo.da, W.ctx.ST7.riepilogo.resta]; };
  assert.deepEqual(await visto('2027-01-03', '2026-12-30'), ['2026-12-28', 45]);
  // negli altri giorni resta la settimana chiusa, finché non si sceglie: scelta per domani si vede ancora, da quel giorno in poi no
  assert.deepEqual([await visto('2026-12-29', null), await visto('2026-12-29', '2026-12-21'), await visto('2026-12-29', '2026-12-30')], Array(3).fill(['2026-12-21', 30]));
  assert.deepEqual([await visto('2026-12-30', '2026-12-30'), await visto('2026-12-31', '2026-12-30'), await visto('2026-12-28', '2026-12-28')], [null, null, null]); assert.deepEqual(chieste.slice(0, 3), ['2026-12-28', '2026-12-28', '2026-12-01']);
  assert.match(PS, /if \(salvo \|\| mentreGuardo\(\)\) return;/);   // guardando un altro la persona di domani non si sceglie al suo posto
});
prova('la persona scelta la domenica esce in alto il lunedì, con il motivo; non se è delicata, archiviata, già sentita oggi o scelta per un altro giorno', async () => {
  const W = await mondo(), leggi2 = async (persona, azioni = [], il = OGGI) => {
    W.ctx.ST7.prima = null; W.ctx.dbq = async (_, r) => r;
    W.ctx.supa.rpc = () => ({ data: { voci: [{ contatto_id: 'z', nome: 'Finta', motivo: 'comeva', giorno: '2026-11-24', cosa: 'X' }] }, error: null });
    const c = { select: () => c, eq: () => c, not: () => c, or: () => c, data: azioni, error: azioni ? null : {} };
    W.ctx.supa.from = t => (t === 'contatti' ? { select: () => ({ eq: () => ({ maybeSingle: () => ({ data: { id: 'z', nome: 'Finta Persona', telefono: '+390000000009', categoria: 'Cliente', eliminato_il: null, quello_che_so: null, ...persona }, error: null }) }) }) } : c);
    await W.ctx.stCaricaPrima('io', OGGI, { prima_vendita: 'z', prima_vendita_il: il });
    return W.ctx.ST7.prima;
  };
  assert.equal(await leggi2({ quello_che_so: { delicato: true } }), null); assert.equal(await leggi2({ categoria: 'Archiviato' }), null); assert.equal(await leggi2({ eliminato_il: 'x' }), null); assert.equal(await leggi2({}, [], '2026-12-11'), null); assert.equal(await leggi2({}, null), null);
  assert.equal(await leggi2({}, [{ tipo_azione: 'Contatto', esito: 'No Risposta', esito_il: OGGI, inizio: OGGI + 'T09:00:00Z' }]), null);
  assert.equal((await leggi2({}, [{ tipo_azione: 'Contatto', esito: 'Ordine', esito_il: '2026-12-10', inizio: OGGI + 'T09:00:00Z' }])).contatto_id, 'z');
  await leggi2({}); const p = W.ctx.stProposta({ gruppi: [] }, []);
  assert.deepEqual([p.titolo, p.perche, p.chiave, p.si.tel], ['Sentire Finta Persona', 'La prima vendita da seguire, scelta ieri. Ha il prodotto da 24 giorni: «Come ti trovi?»', 'seg|z', '+390000000009']);
  assert.notEqual(W.ctx.stProposta({ gruppi: [] }, ['seg|z']).chiave, 'seg|z');   // «Più tardi» e «Ignora» passano avanti
  assert.equal(W.ctx.stProposta({ gruppi: [{ righe: [{ motivo: 'conf', contatto_id: 'k', dato: {} }] }] }, []), null);   // prima ciò che ha un'ora
});
prova('«Un\'altra persona» per il lunedì: un archiviato si rifiuta subito, con una frase', async () => {
  const W = await mondo(), detto = []; W.ctx.scegliScheda = async () => ({ id: 'z', nome: 'Finta', categoria: 'Archiviato' }); W.ctx.chiediConferma = (...x) => detto.push(x[0]); W.ctx.stDelicati = async () => new Set();
  assert.equal(await W.ctx.stAltraPersona('io', 't', true), null); assert.deepEqual(detto, ['È tra gli archiviati']); assert.equal((await W.ctx.stAltraPersona('io', 't')).id, 'z');
});
prova('la migrazione della prima vendita: due campi facoltativi e basta', () => {
  const s = leggi('supabase/migrations/20261229051843_prima_vendita.sql').replace(/--[^\n]*/g, '');
  assert.doesNotMatch(s, /\b(drop |update public|delete from|create |policy|grant|not null)/i); assert.match(s, /on delete set null/);
});
(async () => { for (const [nome, fn] of coda) { await fn(); ok++; console.log('OK  ' + nome); } console.log(`\n${ok} prove superate`); })().catch(e => { console.error(e); process.exit(1); });
