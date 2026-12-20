// Prova della nota Pagine 249 (Ignazio 07/12/2026: «un prompt che riprende la relazione, per tutte le categorie; anche solo una telefonata di piacere»;
// «prima spunti per la telefonata e poi un eventuale messaggio, basiamoci sempre sul materiale BSM»): il prompt «Riprendere la relazione» in ogni scheda
// tranne gli Archiviati, i suoi dati, il materiale N21 e la migrazione. Dati finti. Uso: node tools/banco/prova_prompt_249.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const pag = leggi('pagina-lista.js'), migr = leggi('supabase/migrations/20261207162837_prompt_riconnessione.sql');
let ok = 0;
const prova = (nome, fn) => { try { fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } };
const oggi = '2026-12-07', adesso = '2026-12-07T15:00:00Z';

const voci = [
  { codice: 'agenda_1a1', categoria: 'Partner' }, { codice: 'verso_livello', categoria: 'Partner' },
  { codice: 'ripresa_no', categoria: 'Prospect' }, { codice: 'perche_no', categoria: 'Prospect' }, { codice: 'prepara_telefonata', categoria: 'Prospect' },
  { codice: 'primo_contatto', categoria: 'Prospect' }, { codice: 'riconnessione', categoria: 'Tutti' },
];

prova('Ogni scheda ha «Riprendere la relazione», in coda ai prompt del suo momento; gli Archiviati no', () => {
  const v = c => L.vociPrompt(voci, L.statoPrompt(c, oggi)).map(x => x.codice);
  assert.deepEqual(v({ categoria: 'Partner' }), ['agenda_1a1', 'verso_livello', 'riconnessione']);
  assert.deepEqual(v({ categoria: 'Prospect' }), ['primo_contatto', 'riconnessione']);
  assert.deepEqual(v({ categoria: 'Prospect', ultimo_tipo: 'Contatto', ultima_il: '2026-11-01T10:00:00Z', ultima_fase: 'Riconnessione' }), ['prepara_telefonata', 'primo_contatto', 'riconnessione']);
  assert.deepEqual(v({ categoria: 'Prospect', ultimo_tipo: 'Contatto', ultima_il: '2026-11-01T10:00:00Z', ultima_fase: 'No Interesse' }), ['ripresa_no', 'perche_no', 'riconnessione']);
  for (const cat of ['Cliente', 'Ex Partner/Cliente', 'Referral', 'Unlinked', null]) assert.deepEqual(v({ categoria: cat }), ['riconnessione'], String(cat));
  assert.deepEqual(v({ categoria: 'Archiviato' }), []);
  assert.deepEqual(L.vociPrompt(voci, null), []);
  // spento con prompt_spegni('Tutti'): l'app non lo legge, tutto come prima della 249 (Clienti ed Ex senza prompt: la riga non compare)
  const senza = voci.filter(x => x.categoria !== 'Tutti');
  assert.deepEqual(L.vociPrompt(senza, 'altri'), []);
  assert.deepEqual(L.vociPrompt(senza, 'partner').map(x => x.codice), ['agenda_1a1', 'verso_livello']);
});

prova('datiRelazione: categoria, ultimo contatto con quanto tempo fa ed esito, ultimi contatti, quello che so; niente se non c\'è', () => {
  const azioni = [
    { tipo_azione: 'Contatto', modalita: 'Telefonata', esito: null, completata: false, inizio: '2026-12-20T09:00:00Z' },   // futura: non conta
    { tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'Riconnessione', completata: true, inizio: '2026-11-17T18:00:00Z', note: 'il figlio inizia l\'università' },
    { tipo_azione: 'Contatto', modalita: 'Messaggio', esito: 'Richiamare', completata: true, inizio: '2026-10-01T10:00:00Z' },
  ];
  const d = L.datiRelazione({ contatto: { nome: 'Persona Finta', categoria: 'Unlinked', sesso: 'F', note: ' ama la montagna ' }, azioni, oggi, adesso });
  assert.equal(d.nome, 'Persona Finta'); assert.equal(d.oggi, '07/12/2026'); assert.equal(d.lui_lei, 'lei'); assert.equal(d.o_a, 'a');
  assert.equal(d.categoria, L.nomeCategoria('Unlinked'));   // il nome che si legge («Non collegato»), non quello del database
  assert.equal(d.ultimo_contatto, '17/11/2026, 20 giorni fa · Contatto (Telefonata) · esito Riconnessione');
  assert.equal(d.contatti_recenti, '17/11/2026 · Contatto (Telefonata) · Riconnessione; 01/10/2026 · Contatto (Messaggio) · Richiamare');
  assert.equal(d.note_persona, 'ama la montagna — ultima azione: il figlio inizia l\'università');
  const vecchio = L.datiRelazione({ contatto: { categoria: 'Cliente' }, azioni: [{ tipo_azione: 'Contatto', completata: true, inizio: '2026-03-01T10:00:00Z' }], oggi, adesso });
  assert.equal(vecchio.ultimo_contatto, '01/03/2026, 9 mesi fa · Contatto · fatto');
  const nuovo = L.datiRelazione({ contatto: {}, azioni: [], oggi, adesso });
  assert.equal(nuovo.categoria, 'senza categoria'); assert.equal(nuovo.ultimo_contatto, 'nessun contatto registrato');
  assert.equal(nuovo.contatti_recenti, ''); assert.equal(nuovo.note_persona, ''); assert.equal(nuovo.lui_lei, 'lui o lei');
});

prova('Il testo della migrazione compilato con i dati: niente segnaposto rimasti; il campo a tendina; con «Copia» i vuoti diventano «non noto»', () => {
  const testo = migr.match(/\$t\$([\s\S]*?)\$t\$/)[1];
  const d = L.datiRelazione({ contatto: { nome: 'Persona Finta', categoria: 'Cliente', sesso: 'M' }, azioni: [], oggi, adesso });
  const { marcato, campi } = L.campiPrompt(testo);
  assert.deepEqual(campi.map(c => c.campo), ['Il motivo per cui l{{o_a}} chiamo']);
  const fatto = L.riempiPrompt(L.compilaPrompt(marcato, d), { 0: 'Solo per sapere come sta' });
  assert.doesNotMatch(fatto, /\{\{|⟦/);
  assert.match(fatto, /^Oggi è il 07\/12\/2026\.\n/);
  assert.match(fatto, /Persona: Persona Finta — Cliente\n/);
  assert.match(fatto, /Il motivo per cui lo chiamo: Solo per sapere come sta\n/);
  assert.match(L.nonNoto(fatto), /Quello che so di lui: non noto/);
  // l'ordine voluto da Ignazio: prima gli spunti per la telefonata, poi il messaggio, solo se serve; il lavoro solo se lo chiede l'altro
  assert.ok(fatto.indexOf('1) gli spunti per la telefonata') < fatto.indexOf('2) poi, solo se serve'));
  assert.match(fatto, /Del lavoro si parla solo se è lui a chiederlo\./);
  assert.doesNotMatch(fatto, /\b(compra|abbonati|fai)\b/i);
});

prova('Materiale BSM: «Copia» aggiunge le tracce e i capitoli adatti alla relazione, senza Paure e Sponsorizzare; fuori dai Partner niente Training avanzato', () => {
  const righe = [
    { id: 't1', tipo: 'traccia', oratore: 'Oratore Finto', titolo: 'Ascoltare le persone', bsm: 'Persone', temi: ['Relazioni', 'Amici'], plat: 'Punti: uno', aggiornata_il: '2026-12-01' },
    { id: 't2', tipo: 'traccia', oratore: 'Oratore Finto', titolo: 'Paura del telefono', bsm: 'Persone', temi: ['Relazioni', 'Paure'], plat: 'Punti: due', aggiornata_il: '2026-12-01' },
    { id: 't3', tipo: 'traccia', oratore: 'Altra Oratrice', titolo: 'Avanzato', bsm: 'Training avanzato', temi: ['Relazioni', 'Famiglia'], plat: 'Punti: tre', aggiornata_il: '2026-12-01' },
    { id: 'l1#1', tipo: 'libro', oratore: 'Autore Finto', titolo: 'Libro finto', capitolo: 'Cap. 1', temi: ['Relazioni', 'Famiglia', 'Amici'], plat: 'Punti: libro', aggiornata_il: '2026-11-01' },
  ];
  assert.deepEqual(L.scegliPlat(righe, 'riconnessione', true).map(r => r.id), ['l1#1', 't1']);
  assert.deepEqual(L.scegliPlat(righe, 'riconnessione', false).map(r => r.id), ['l1#1', 't1', 't3']);
  assert.match(pag, /scelta\.voce\.categoria === 'Prospect' \|\| \(scelta\.voce\.categoria === 'Tutti' && c\.categoria !== 'Partner'\)/);
});

prova('App: la riga «Prompt» in ogni scheda tranne gli Archiviati; i dati per tutte le categorie; la scritta della riga', () => {
  assert.match(pag, /\$\{c\.categoria !== 'Partner' && c\.categoria !== 'Archiviato' \? '<span id="prompt-posto"><\/span>' : ''\}/);
  assert.match(pag, /if \(!posto \|\| !contattoId \|\| categoria === 'Archiviato'\) return;/);
  assert.match(pag, /if \(c\.categoria !== 'Partner'\) \{   \/\/ nota 229/);
  assert.match(pag, /\.\.\.MB21Lista\.datiPromptProspect\(\{ contatto, azioni, oggi, adesso \}\), \.\.\.MB21Lista\.datiRelazione\(\{ contatto, azioni, oggi, adesso \}\)/);
  assert.match(pag, /select\('tipo_azione, modalita, esito, inizio, completata, punti, riflessione, note'\)/);
  assert.match(pag, /stato === 'altri' \? 'Per riprendere la relazione: da copiare in Claude, già con i suoi dati'/);
});

prova('Migrazione: solo aggiunte (un prompt «Tutti» e le sue voci), controllo finale, niente cancellazioni né modifiche', () => {
  assert.match(migr, /\('riconnessione', 'Riprendere la relazione', 'Tutti', 200,/);
  assert.match(migr, /on conflict \(codice\) do nothing;/);
  assert.equal((migr.match(/\('riconnessione', 'Il motivo per cui l\{\{o_a\}\} chiamo', '/g) || []).length, 5);
  assert.match(migr, /raise exception 'riconnessione: il prompt non è come previsto'/);
  const codice = migr.split('\n').filter(r => !r.startsWith('--')).join('\n');
  assert.doesNotMatch(codice, /\b(update|delete|drop|alter|truncate)\b/i);
});

console.log(`${ok} prove superate`);
