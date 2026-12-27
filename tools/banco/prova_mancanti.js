// «Informazioni che mancano» (Ignazio 27/12/2026): si chiedono prima di «Copia per Claude» e restano nella scheda. Dati inventati.
// Uso: node tools/banco/prova_mancanti.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js'), leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prova = (nome, fn) => { try { fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } };
const ELENCO = '# Apertura\nCiao\n## Informazioni che mancano\n- Il motivo del no, con le sue parole.\n- Le persone care, le passioni, quando è comodo sentirla.\n\n**In breve:** chiama.';
const brevi = t => L.informazioniMancanti(t).map(v => [v.domanda, v.campo]);

prova('Le voci: da un elenco e da una riga con le virgole; quelle della scheda vanno al loro posto', () => {
  assert.deepEqual(brevi(ELENCO), [['Il motivo del no, con le sue parole', null], ['Le persone care', 'famiglia'], ['Le passioni', 'interessi'], ['Quando è comodo sentirla', 'orari']]);
  assert.deepEqual(brevi('**Informazioni che mancano:** le sue passioni e gli orari comodi, se è andata (dove, e quando).\nIn breve: x'), [['Le sue passioni', 'interessi'], ['Gli orari comodi', 'orari'], ['Se è andata (dove, e quando)', null]]);
  for (const t of ['', 'Niente titolo', 'Informazioni che mancano: nessuna.\nIn breve: x', '## Informazioni che mancano\nIn breve: x']) assert.deepEqual(brevi(t), []);
});
prova('Nel campo della scheda solo le voci che sono tutte lì; le altre con la loro domanda', () => {
  const campo = t => L.informazioniMancanti('## Informazioni che mancano\n- ' + t)[0].campo;
  for (const t of ['La motivazione del no', 'Un luogo comodo per il caffè', 'Se il marito ha dubbi', 'Gli interessi dei figli', "Se le persone care sono d'accordo", 'Se è interessata al progetto', 'I suoi dubbi sul prezzo', 'La famiglia', 'Gli orari di lavoro']) assert.equal(campo(t), null, t);
  for (const [t, k] of [['I suoi interessi.', 'interessi'], ['Le sue passioni', 'interessi'], ['Il suo sogno (da scoprire)', 'sogno'], ['I suoi orari', 'orari'], ['Il momento comodo per sentirsi', 'orari'], ['Quando le è più comodo sentirti', 'orari'], ['I dubbi, con le sue parole', 'dubbi']]) assert.equal(campo(t), k, t);
});
prova('Niente sparisce: campi doppi, molte voci, voci lunghe, frase prima dell\'elenco, righe senza trattino, testo dopo', () => {
  const T = '## Informazioni che mancano\n';
  assert.deepEqual(brevi(T + '- I suoi orari\n- Quando è comodo sentirla'), [['I suoi orari', 'orari'], ['Quando è comodo sentirla', null]]);
  assert.equal(brevi(T + Array.from({ length: 15 }, (_, i) => `- voce ${i}`).join('\n')).length, 15);
  assert.equal(brevi(T + '- ' + 'a'.repeat(200))[0][0].length, 200); assert.match(L.rispostaHtml(T + '- ' + 'a'.repeat(500)), /a{500}/);
  for (const t of [T + 'Ecco cosa mi servirebbe sapere:\n- Uno\n- Due', 'Informazioni che mancano: ecco cosa mi servirebbe sapere\n- Uno\n- Due']) { assert.deepEqual(brevi(t), [['Uno', null], ['Due', null]]); assert.match(L.parteDaChiedere(t).intro, /servirebbe sapere/); }
  assert.deepEqual(brevi(T + 'Uno\nDue\nIn breve: x'), [['Uno', null], ['Due', null]]); assert.match(L.rispostaHtml(T + '- Uno\nUna frase dopo'), /<p>Una frase dopo<\/p>/);
});
prova('«Annulla» torna indietro solo sulla voce cambiata', () => {
  const v = { so: { orari: 'sera' }, figli: 'si', figli_quanti: '2', risposte: [{ d: 'A', r: '1' }] };
  const c = { so: { orari: 'mattina' } }, dopo = L.cambiaQuelloCheSo(L.cambiaQuelloCheSo(v, c), { risposta: { d: 'B', r: '2' } }), torna = L.cambiaQuelloCheSo(dopo, L.cambioInverso(v, c));
  assert.equal(torna.so.orari, 'sera'); assert.deepEqual(torna.risposte.map(x => x.d), ['A', 'B']);
  assert.deepEqual(L.cambioInverso(v, { figli: 'no' }), { figli: 'si', figli_quanti: '2' }); assert.deepEqual(L.cambioInverso(v, { risposta: { d: 'A', r: '' } }), { risposta: { d: 'A', r: '1' } });
  assert.notEqual(L.chiaveDomanda('A'), L.chiaveDomanda('B'));
});
const PROMPT = "Note: {{note}}\nL'ultima cosa che so di {{lui_lei}}: [DA COMPILARE]\nL'ultimo messaggio che ho scritto a {{lui_lei}}, parole esatte: [DA COMPILARE]\nEvento a cui potrei invitarl{{o_a}}: [DA COMPILARE]";
prova('Prima di copiare si chiede quello che Claude ha detto che manca e le voci vuote della scheda; le risposte già scritte ricompaiono', () => {
  const v = { famiglia_stato: 'sposato', so: { interessi: 'mare' }, risposte: [{ d: 'Il motivo del no, con le sue parole', r: 'poco tempo' }] };
  const a = L.daChiedere({ v, senza: v, sesso: 'F', risposta: ELENCO + '\n', scheda: true });
  assert.deepEqual(a.voci.map(x => x.campo), ['famiglia', 'orari', 'sogno', 'dubbi']);   // non il motivo (risposto) né le passioni (scritte)
  assert.equal(a.voci[2].domanda, 'Il suo sogno, o cosa la motiva'); assert.deepEqual(a.scritte, [{ domanda: 'Il motivo del no, con le sue parole', campo: null, r: 'poco tempo' }]);
  assert.deepEqual(L.daChiedere({ v: null, senza: null, sesso: null, risposta: '', scheda: true }).voci.map(x => x.campo), ['famiglia', 'interessi', 'sogno', 'orari', 'dubbi']);
  // Partner: solo le domande di Claude, ognuna con la sua domanda
  assert.deepEqual(L.daChiedere({ v: null, senza: null, risposta: ELENCO, scheda: false }).voci.map(x => x.campo), [null, null, null, null]);
  assert.deepEqual(L.daChiedere({ v: null, senza: null, risposta: '', scheda: false }).voci, []);
});
prova('Le caselle del prompt che parlano della persona restano: nella casella una volta sola, negli altri prompt tra le note, anche se cambia il Sesso', () => {
  const { campi } = L.campiPrompt(PROMPT), v = { risposte: [{ d: "L'ultima cosa che so di lei", r: 'Ha cambiato casa' }, { d: 'È andata?', r: 'sì' }] };
  assert.deepEqual(campi.map(f => L.casellaResta(f.campo)), [true, true, false]);
  for (const sesso of ['F', null]) { const r = L.caselleRicordate(campi, v, sesso); assert.deepEqual(r.valori, { 0: 'Ha cambiato casa' }); assert.equal(r.nomi[0], "L'ultima cosa che so di lei"); assert.deepEqual(r.so.risposte.map(x => x.d), ['È andata?']); }
  assert.equal(v.risposte.length, 2); assert.equal(L.caselleRicordate(campi, null, 'M').nomi[1], "L'ultimo messaggio che ho scritto a lui, parole esatte");
  assert.equal(L.conRisposta([], "L'ultimo messaggio che ho scritto a lui, parole esatte", 'a'.repeat(700))[0].r.length, 600); assert.equal(L.conRisposta([], 'Altro', 'a'.repeat(700))[0].r.length, 160);
});
prova('Una casella già scritta torna divisa tra le voci scelte e la frase a mano', () => {
  const testi = ['Ha cambiato lavoro', 'Ha cambiato lavoro, da poco', 'Si è trasferita'];
  for (const [scelte, scritto] of [[['Si è trasferita', 'Ha cambiato lavoro'], 'corre, ogni giorno'], [['Ha cambiato lavoro, da poco'], ''], [[], 'Ha cambiato lavoro spesso'], [[], '']]) assert.deepEqual(L.dividiCampo(L.valoreCampo(scelte, scritto), testi), { scelte, scritto });
});
prova('Le risposte: nuova, cambiata, tolta; il resto di «Quello che so» non si tocca', () => {
  let q = L.cambiaQuelloCheSo({ relazione: 'amico', so: { sogno: 'una casa' } }, { risposte: L.conRisposta([], 'Il motivo del no', ' poco tempo ') });
  assert.deepEqual(q, { relazione: 'amico', so: { sogno: 'una casa' }, risposte: [{ d: 'Il motivo del no', r: 'poco tempo' }] });
  q = L.cambiaQuelloCheSo(q, { so: { interessi: 'mare' } }); assert.equal(q.risposte.length, 1);
  assert.deepEqual(L.conRisposta(q.risposte, 'Il motivo del no', 'altro'), [{ d: 'Il motivo del no', r: 'altro' }]); assert.deepEqual(L.conRisposta(q.risposte, 'Il motivo del no', ''), []);
  assert.equal(L.cambiaQuelloCheSo({ risposte: q.risposte }, { risposte: [] }), null); assert.deepEqual(L.quelloCheSo({ risposte: 'x' }).risposte, []);
});
prova('Arrivano a Claude la volta dopo, per tutti: Prospect, relazione e Partner; e nel file della lista', () => {
  const contatto = { nome: 'X', note: 'nota', quello_che_so: { risposte: [{ d: 'Il motivo del no', r: 'poco tempo' }, { d: 'È andata?', r: 'sì' }] } }, b = { contatto, azioni: [], oggi: '2026-12-27', adesso: '2026-12-27T10:00:00Z' };
  for (const t of [L.datiPromptProspect(b).note, L.datiRelazione(b).note_persona, L.datiPrompt({ ...b, nome: 'X', volumi: [] }).note_scheda, L.quelloCheSoScritto(contatto.quello_che_so)]) { assert.match(t, /Il motivo del no: poco tempo/); assert.match(t, /È andata\? sì/); }
});
prova('Il foglio: si salva prima di mandare a Claude; in sola lettura o senza rete niente spazi; la domanda è protetta; la risposta si legge soltanto', () => {
  const p = leggi('pagina-lista.js'), f = p.slice(p.indexOf('async function foglioPrompt'), p.indexOf('function copiaSubito')), r = p.slice(p.indexOf('function leggiRisposta'), p.indexOf('async function eliminaRisposta'));
  assert.match(f, /const scrive = !soloLettura\(\) && !ST\.offline/); assert.ok(f.indexOf('if (!await salva())') < f.indexOf('await clManda(')); assert.match(f, /<label>\$\{esc\(v\.domanda\)\}/); assert.match(p, /SCRIVO_SO\.then\(fa, fa\)/);
  assert.doesNotMatch(r, /<input/); assert.match(p, /testo\('ris_' \+ L\.chiaveDomanda\(x\.d\), esc\(x\.d\), x\.r/); assert.match(leggi('pagina-claude.js'), /L\.riempiPrompt\(L\.compilaPrompt\(marcato, dati\), gia\.valori\)/);
  assert.match(L.REGOLE_RISPOSTA, /«Informazioni che mancano»/);
});
console.log(`${ok} prove superate`);
