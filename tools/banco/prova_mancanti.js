// «Informazioni che mancano» (Ignazio 27/12/2026): si chiedono prima di «Copia per Claude» e restano nella scheda. Dati inventati.
// Uso: node tools/banco/prova_mancanti.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js'), leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prova = (nome, fn) => { try { fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } };
const ELENCO = '# Apertura\nCiao\n## Informazioni che mancano\n- Il motivo del no, con le sue parole.\n- Le persone care, le passioni, quando è comodo sentirla.\n\n**In breve:** chiama.';
const brevi = t => L.informazioniMancanti(t).map(v => [v.domanda, v.campo]);

prova('Le voci: da un elenco e da una riga con le virgole; quelle della scheda vanno al loro posto', () => {
  assert.deepEqual(brevi(ELENCO), [['Il motivo del no, con le sue parole', 'dubbi'], ['Le persone care', 'famiglia'], ['Le passioni', 'interessi'], ['Quando è comodo sentirla', 'orari']]);
  assert.deepEqual(brevi('**Informazioni che mancano:** le sue passioni e gli orari comodi, se è andata (dove, e quando).\nIn breve: x'), [['Le sue passioni', 'interessi'], ['Gli orari comodi', 'orari'], ['Se è andata (dove, e quando)', 'altro']]);
  for (const t of ['', 'Niente titolo', 'Informazioni che mancano: nessuna.\nIn breve: x', '## Informazioni che mancano\nIn breve: x']) assert.deepEqual(brevi(t), []);
});
prova('Ogni domanda sotto un titolo: lo dice Claude, o si riconosce; quello che non si riconosce è «Altro»', () => {
  const T = '## Informazioni che mancano\n';
  assert.deepEqual(brevi(T + '- Famiglia: come sta il nipotino.\n- **Freno:** tempo, soldi, o altro?\n- Interessi / Hobby: cosa fa la domenica\n- Sogno: cosa vorrebbe\n- Orari: quando sentirla\n- Altro: se lavora ancora in negozio\n- Famiglia: quanti figli'),
    [['Come sta il nipotino', 'famiglia'], ['Tempo, soldi, o altro?', 'dubbi'], ['Cosa fa la domenica', 'interessi'], ['Cosa vorrebbe', 'sogno'], ['Quando sentirla', 'orari'], ['Se lavora ancora in negozio', 'altro'], ['Quanti figli', 'famiglia']]);
  const campo = t => L.informazioniMancanti(T + '- ' + t)[0].campo;
  for (const t of ['Un luogo comodo per il caffè', 'Se il marito ha dubbi', 'Gli interessi dei figli', "Se le persone care sono d'accordo", 'La famiglia', 'Gli orari di lavoro']) assert.equal(campo(t), 'altro', t);
  for (const [t, k] of [['La motivazione del no', 'dubbi'], ['I suoi interessi.', 'interessi'], ['Il suo sogno (da scoprire)', 'sogno'], ['Quando le è più comodo sentirti', 'orari'], ['I dubbi, con le sue parole', 'dubbi']]) assert.equal(campo(t), k, t);
  assert.match(L.REGOLE_RISPOSTA, /Famiglia, Interessi, Sogno, Orari, Freno, Altro/);
});
prova('Niente sparisce: campi doppi, molte voci, voci lunghe, frase prima dell\'elenco, righe senza trattino, testo dopo', () => {
  const T = '## Informazioni che mancano\n';
  assert.deepEqual(brevi(T + '- I suoi orari\n- Quando è comodo sentirla'), [['I suoi orari', 'orari'], ['Quando è comodo sentirla', 'orari']]);
  assert.equal(brevi(T + Array.from({ length: 15 }, (_, i) => `- voce ${i}`).join('\n')).length, 15);
  assert.equal(brevi(T + '- ' + 'a'.repeat(200))[0][0].length, 200); assert.match(L.rispostaHtml(T + '- ' + 'a'.repeat(500)), /a{500}/);
  for (const t of [T + 'Ecco cosa mi servirebbe sapere:\n- Uno\n- Due', 'Informazioni che mancano: ecco cosa mi servirebbe sapere\n- Uno\n- Due']) { assert.deepEqual(brevi(t), [['Uno', 'altro'], ['Due', 'altro']]); assert.match(L.parteDaChiedere(t).intro, /servirebbe sapere/); }
  assert.deepEqual(brevi(T + 'Uno\nDue\nIn breve: x'), [['Uno', 'altro'], ['Due', 'altro']]); assert.match(L.rispostaHtml(T + '- Uno\nUna frase dopo'), /<p>Una frase dopo<\/p>/);
});
prova('«Annulla» torna indietro solo sulla voce cambiata', () => {
  const v = { so: { orari: 'sera' }, figli: 'si', figli_quanti: '2', risposte: [{ d: 'A', r: '1' }] };
  const c = { so: { orari: 'mattina' } }, dopo = L.cambiaQuelloCheSo(L.cambiaQuelloCheSo(v, c), { risposta: { d: 'B', r: '2' } }), torna = L.cambiaQuelloCheSo(dopo, L.cambioInverso(v, c));
  assert.equal(torna.so.orari, 'sera'); assert.deepEqual(torna.risposte.map(x => x.d), ['A', 'B']);
  assert.deepEqual(L.cambioInverso(v, { figli: 'no' }), { figli: 'si', figli_quanti: '2' }); assert.deepEqual(L.cambioInverso(v, { risposta: { d: 'A', r: '' } }), { risposta: { d: 'A', r: '1' } });
  assert.notEqual(L.chiaveDomanda('A'), L.chiaveDomanda('B'));
});
const PROMPT = "Note: {{note}}\nL'ultima cosa che so di {{lui_lei}}: [DA COMPILARE]\nL'ultimo messaggio che ho scritto a {{lui_lei}}, parole esatte: [DA COMPILARE]\nEvento a cui potrei invitarl{{o_a}}: [DA COMPILARE]";
const AZ = (g, esito, note) => ({ inizio: g + 'T10:00:00Z', tipo_azione: 'Contatto', esito, note }), OGGI = '2026-12-27', ORA = '2026-12-27T10:00:00Z';
prova('L\'ultima volta: un tentativo a vuoto non conta; «vecchio» dopo sei mesi, o se non ci si è mai sentiti', () => {
  const u = L.ultimaVolta([AZ('2026-12-20', 'No Risposta', ''), AZ('2021-05-27', 'No Interesse', ' il marito '), AZ('2027-01-02', 'Richiamare', 'x')], OGGI, ORA);
  assert.deepEqual(u, { quando: '27/05/2021', esito: 'No Interesse', nota: 'il marito', notaDel: '', vecchio: true });
  assert.equal(L.ultimaVolta([AZ('2026-12-01', 'Richiamare'), AZ('2021-05-27', 'No Interesse', 'x')], OGGI, ORA).notaDel, '27/05/2021');
  assert.equal(L.ultimaVolta([AZ('2026-12-01', 'Richiamare')], OGGI, ORA).vecchio, false); assert.equal(L.ultimaVolta([], OGGI, ORA).vecchio, true); assert.equal(L.ultimaVolta(null, OGGI, ORA).quando, '');
});
prova('«Claude ha già»: solo i nomi di quello che è scritto', () => {
  assert.deepEqual(L.giaNoto({ sesso: 'F', professione: 'negozio', citta: 'Bari', note: 'x', quello_che_so: { famiglia_stato: 'sposato', so: { dubbi: 'tempo' } } }), ['Famiglia', 'Lavoro', 'Città', 'Freno / Dubbio', 'Note']);
  assert.deepEqual(L.giaNoto({}), []);
});
prova('«Per la scheda»: solo righe con uno dei sei titoli; si aggiungono in coda, senza doppioni e senza cancellare; «Annulla» torna a prima', () => {
  const T = '## Da chiedere, se viene naturale\n- Altro: lavora ancora in negozio?\n- Orari: quando sentirsi?\n\n**Per la scheda**\n- **Famiglia:** è diventata nonna.\n- Orari: meglio dopo le 18\n- Lavoro: commessa\n- Freno: nessuno\n- senza titolo\n\n**In breve:** chiama.';
  assert.deepEqual(brevi(T), [['Lavora ancora in negozio?', 'altro'], ['Quando sentirsi?', 'orari']]);
  const fatti = L.fattiPerScheda(T); assert.deepEqual(fatti, [{ campo: 'famiglia', testo: 'È diventata nonna' }, { campo: 'orari', testo: 'Meglio dopo le 18' }]);
  for (const t of ['', '## Per la scheda\nNiente di nuovo.', 'In breve: x']) assert.deepEqual(L.fattiPerScheda(t), []);
  const v = { relazione: 'amico', so: { famiglia: 'due sorelle', orari: 'x'.repeat(75) } }, n = L.cambiaQuelloCheSo(v, { fatti });
  assert.deepEqual(n, { relazione: 'amico', so: { famiglia: 'due sorelle; È diventata nonna', orari: 'x'.repeat(75), altro: 'Orari: Meglio dopo le 18' } });
  assert.deepEqual(L.cambiaQuelloCheSo(n, { fatti }), n); assert.deepEqual(L.cambiaQuelloCheSo(n, L.cambioInverso(v, { fatti })), v);
  const pieno = { so: { altro: 'y'.repeat(299), orari: 'x'.repeat(75) } }; assert.deepEqual(L.cambiaQuelloCheSo(pieno, { fatti: [fatti[1]] }), pieno);
  assert.match(L.REGOLE_RISPOSTA, /«Per la scheda»/); assert.match(L.REGOLE_RISPOSTA, /mai ipotesi/);
});
prova('Le note: l\'ultima e le due prima, con la data', () => {
  const azioni = [AZ('2026-12-01', 'Richiamare', 'nonna'), AZ('2026-11-01', 'No Risposta', ''), AZ('2021-05-27', 'No Interesse', 'il marito')], b = { contatto: { nome: 'X' }, azioni, oggi: OGGI, adesso: ORA };
  for (const t of [L.datiPromptProspect(b).note, L.datiRelazione(b).note_persona]) assert.match(t, /ultima azione: nonna — il 27\/05\/2021: il marito/);
});
prova('I titoli arrivano a Claude in tutti i prompt, anche ai Partner; il freno riempie «Motivo del no» se manca; «Altro» non diventa una domanda', () => {
  const contatto = { nome: 'X', sesso: 'F', quello_che_so: { so: { dubbi: 'il tempo', altro: 'ha cambiato casa' } } }, b = { contatto, azioni: [], oggi: '2026-12-27', adesso: '2026-12-27T10:00:00Z' }, p = L.datiPromptProspect(b);
  for (const t of [p.note, L.datiRelazione(b).note_persona, L.datiPrompt({ ...b, nome: 'X', volumi: [] }).note_scheda]) { assert.match(t, /Freno \/ Dubbio: il tempo/); assert.match(t, /Altro: ha cambiato casa/); }
  assert.equal(p.motivo_no, 'il tempo'); assert.doesNotMatch(p.note, /; *$|; ;/m);
  assert.deepEqual(L.cambiaQuelloCheSo(contatto.quello_che_so, { so: { altro: '' } }), { so: { dubbi: 'il tempo' } });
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
prova('Il foglio: si salva prima di mandare a Claude; in sola lettura o senza rete niente domanda; dalla risposta si può preparare di nuovo', () => {
  const p = leggi('pagina-lista.js'), f = p.slice(p.indexOf('async function foglioPrompt'), p.indexOf('function copiaSubito')), r = p.slice(p.indexOf('function leggiRisposta'), p.indexOf('async function eliminaRisposta'));
  assert.match(f, /const scrive = !soloLettura\(\) && !ST\.offline/); assert.match(f, /chiede = corto && scrive && letti\.ultima\.vecchio/); assert.ok(f.indexOf('if (!await salva())') < f.indexOf('await clManda(')); assert.match(p, /SCRIVO_SO\.then\(fa, fa\)/);
  assert.match(f, /«\$\{esc\(u\.nota\)\}»/); assert.match(leggi('pagina-claude.js'), /esc\(u\.nota\.length > 140/); assert.match(r, /ri-rifai/); assert.doesNotMatch(r, /<input/);
  assert.match(p, /testo\('ris_' \+ L\.chiaveDomanda\(x\.d\), esc\(x\.d\), x\.r/); assert.match(leggi('pagina-claude.js'), /await fattiInScheda\(nuove\)/);
});
console.log(`${ok} prove superate`);
