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
  assert.match(s, /ST\.offline \|\| soloLettura\(\)\) return null/); assert.match(s, /SALVA_MANCANTI\.then\(fa, fa\)/); assert.match(s, /\$\{esc\(v\.domanda\)\}/); assert.match(p, /testo\('ris_' \+ i, esc\(x\.d\), x\.r/);
  assert.match(L.REGOLE_RISPOSTA, /«Informazioni che mancano»/);
});
console.log(`${ok} prove superate`);
