// «Informazioni che mancano» con lo spazio per rispondere (Ignazio 27/12/2026). Dati inventati.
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
  assert.equal(brevi(T + '- ' + 'a'.repeat(200))[0][0].length, 200); assert.match(L.rispostaHtml(T + '- ' + 'a'.repeat(500), true), /a{500}/);
  for (const t of [T + 'Ecco cosa mi servirebbe sapere:\n- Uno\n- Due', 'Informazioni che mancano: ecco cosa mi servirebbe sapere\n- Uno\n- Due']) { assert.deepEqual(brevi(t), [['Uno', null], ['Due', null]]); assert.match(L.parteDaChiedere(t).intro, /servirebbe sapere/); }
  assert.deepEqual(brevi(T + 'Uno\nDue\nIn breve: x'), [['Uno', null], ['Due', null]]); assert.match(L.rispostaHtml(T + '- Uno\nUna frase dopo', true), /<p>Una frase dopo<\/p>/);
});
prova('«Annulla» torna indietro solo sulla voce cambiata', () => {
  const v = { so: { orari: 'sera' }, figli: 'si', figli_quanti: '2', risposte: [{ d: 'A', r: '1' }] };
  const c = { so: { orari: 'mattina' } }, dopo = L.cambiaQuelloCheSo(L.cambiaQuelloCheSo(v, c), { risposta: { d: 'B', r: '2' } }), torna = L.cambiaQuelloCheSo(dopo, L.cambioInverso(v, c));
  assert.equal(torna.so.orari, 'sera'); assert.deepEqual(torna.risposte.map(x => x.d), ['A', 'B']);
  assert.deepEqual(L.cambioInverso(v, { figli: 'no' }), { figli: 'si', figli_quanti: '2' }); assert.deepEqual(L.cambioInverso(v, { risposta: { d: 'A', r: '' } }), { risposta: { d: 'A', r: '1' } });
  assert.notEqual(L.chiaveDomanda('A'), L.chiaveDomanda('B'));
});
prova('Il testo da leggere: quella parte lascia il posto agli spazi, il resto uguale; senza spazi resta come prima', () => {
  const con = L.rispostaHtml(ELENCO, true), senza = L.rispostaHtml(ELENCO);
  assert.doesNotMatch(con, /mancano|motivo del no/); assert.match(con, /<h4>Apertura<\/h4><p>Ciao<\/p>$/); assert.match(senza, /<h4>Informazioni che mancano<\/h4>/);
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
prova('Si salva dai dati di adesso, una per volta; in sola lettura o senza rete niente spazi; la domanda è protetta', () => {
  const p = leggi('pagina-lista.js'), s = p.slice(p.indexOf('async function mancantiDi'), p.indexOf('async function eliminaRisposta'));
  assert.match(s, /ST\.offline \|\| soloLettura\(\)\) return null/); assert.match(p, /SCRIVO_SO\.then\(fa, fa\)/); assert.match(s, /r\.contatto_id === LS\.contatto\.id/); assert.match(s, /\$\{esc\(v\.domanda\)\}/); assert.match(p, /testo\('ris_' \+ L\.chiaveDomanda\(x\.d\), esc\(x\.d\), x\.r/);
  assert.match(L.REGOLE_RISPOSTA, /«Informazioni che mancano»/);
});
console.log(`${ok} prove superate`);
