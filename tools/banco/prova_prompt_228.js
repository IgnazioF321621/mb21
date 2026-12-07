// Prova della nota Pagine 228 (Ignazio 02/12/2026): la «Libreria Prompt» nella scheda Partner, per l'Admin e per la partner («tutto va per tutte e due»).
// I testi stanno in `prompt_templates` (migrazione 20261202170000); MB21Lista.datiPrompt prepara i dati del partner, MB21Lista.compilaPrompt riempie i
// segnaposto {{campo}} e lascia [DA COMPILARE] dove manca il dato. Dati finti. Uso: node tools/banco/prova_prompt_228.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

const squadra = [
  { partner_id: 'A0', sponsor_id: null, nome: 'FINTO, UTENTE', data_ingresso: '2015-01-10' },
  { partner_id: 'A1', sponsor_id: 'A0', nome: 'FINTO, MARCO', data_ingresso: '2024-03-05' },
  { partner_id: 'A2', sponsor_id: 'A1', nome: 'FINTA, PERSONA', data_ingresso: '2026-09-20' },
];
const volumi = [
  { partner_id: 'A2', mese: 202610, vpp: 450, vpg: 900, bonus: 9, clienti: 4, ordini: 3, al_livello_successivo: 100 },
  { partner_id: 'A2', mese: 202611, vpp: 120, vpg: 1500, bonus: 12, clienti: 5, ordini: 2, al_livello_successivo: 300 },
  { partner_id: 'A2', mese: 202612, vpp: 80, vpg: 600, bonus: 6, clienti: 2, ordini: 1, al_livello_successivo: 250 },
];
const azioni = [
  { tipo_azione: 'Contatto', modalita: 'Telefonata', esito: null, completata: false, inizio: '2026-12-10T09:00:00Z' },   // futura: non conta
  { tipo_azione: 'Follow-up', modalita: 'Di persona', esito: 'Fatto', completata: true, inizio: '2026-11-28T17:30:00Z',
    punti: [{ t: 'rivedere la lista nomi' }, { t: 'fissare 2 PM', fatto: true }], riflessione: [{ chiave: 'migliorare', domanda: '?', risposta: 'più ascolto' }] },
  { tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'Richiamare', completata: true, inizio: '2026-11-20T10:00:00Z' },
  { tipo_azione: 'Piano Marketing', modalita: 'PM 1a1', esito: 'Iscrizione', completata: true, inizio: '2026-09-20T15:00:00Z' },   // oltre 30 giorni
];
const base = { nome: 'Persona Finta', partner: squadra[2], sponsor: 'Marco Finto', volumi, azioni, traguardo: null, generazione: 2,
  oggi: '2026-12-02', adesso: '2026-12-02T15:00:00Z' };

prova('compilaPrompt: i segnaposto con dato si riempiono, gli altri restano [DA COMPILARE]', () => {
  assert.equal(L.compilaPrompt('Ciao {{nome}}, {{ruolo}} e {{ignoto}}', { nome: 'Persona Finta', ruolo: '  ' }), 'Ciao Persona Finta, [DA COMPILARE] e [DA COMPILARE]');
  assert.equal(L.compilaPrompt('[DA COMPILARE] resta', {}), '[DA COMPILARE] resta');
  assert.equal(L.compilaPrompt('{{ nome }}', { nome: 'X' }), 'X');
});

prova('generazioneDi: quante generazioni sotto chi guarda (1 = prima linea)', () => {
  assert.equal(L.generazioneDi(squadra, 'A1', 'A0'), 1);
  assert.equal(L.generazioneDi(squadra, 'A2', 'A0'), 2);
  assert.equal(L.generazioneDi(squadra, 'A2', 'A1'), 1);
  assert.equal(L.generazioneDi(squadra, 'A1', 'A2'), null);   // sopra di me: non è del mio gruppo
  assert.equal(L.generazioneDi(squadra, 'A0', 'A0'), null);
});

prova('{{ruolo}}: il massimo mai registrato di bonus e di VPP, anche di mesi diversi (dalla nota 237 con il mese; la linea sta in {{persona}})', () => {
  const d = L.datiPrompt(base);
  assert.equal(d.ruolo, 'Bonus 12% (novembre 2026) · 450 VPP (ottobre 2026)');
  assert.equal(d.persona, '2° livello del gruppo');
  assert.equal(L.datiPrompt({ ...base, generazione: 1 }).persona, '1ª linea');
  assert.equal(L.datiPrompt({ ...base, volumi: [], generazione: 1 }).ruolo, '');
  assert.equal(L.datiPrompt({ ...base, volumi: [], generazione: null }).persona, '');
  assert.equal(L.datiPrompt({ ...base, volumi: [{ mese: 202612, vpp: 100, bonus: 3.5 }], generazione: null }).ruolo, 'Bonus 3,5% (dicembre 2026) · 100 VPP (dicembre 2026)');
});

prova('{{report}}: mese in corso e mese prima; {{target}}: il traguardo se c\'è, altrimenti i punti al livello successivo del mese', () => {
  const d = L.datiPrompt(base);
  assert.equal(d.report, 'Dicembre 2026 (fino a oggi): 80 VPP · 600 VPG · Bonus 6% · 2 clienti · 1 ordine; Novembre 2026: 120 VPP · 1500 VPG · Bonus 12% · 5 clienti · 2 ordini');
  assert.equal(d.target, 'mancano 250 VPG (volume di gruppo) al prossimo scaglione del bonus (dicembre 2026)');   // nota 237
  assert.equal(L.datiPrompt({ ...base, traguardo: { nome: 'Leaders Club', mancano: ['2 prime linee', '5 CEP'], mese: '2026-12-01' } }).target, 'Leaders Club (dicembre 2026): mancano 2 prime linee, 5 CEP');
  assert.equal(L.datiPrompt({ ...base, volumi: [] }).target, '');
  // gennaio: il mese prima è dicembre dell'anno prima
  const g = L.datiPrompt({ ...base, oggi: '2027-01-05', volumi: [{ mese: 202612, vpp: 1, vpg: 2, bonus: 3 }] });
  assert.equal(g.report, 'Dicembre 2026: 1 VPP · 2 VPG · Bonus 3%');
});

prova('{{azioni_recenti}}, {{data_call}} e {{impegni_scorsa_call}} dalle azioni con lui (passate, ultimi 30 giorni, al massimo 5)', () => {
  const d = L.datiPrompt(base);
  assert.equal(d.azioni_recenti, '28/11 · Follow-up (Di persona) · Fatto; 20/11 · Contatto (Telefonata) · Richiamare');
  assert.equal(d.data_call, '28/11/2026');
  assert.equal(d.impegni_scorsa_call, 'punti da trattare: rivedere la lista nomi; fissare 2 PM — feedback: più ascolto');
  const vuoto = L.datiPrompt({ ...base, azioni: [] });
  assert.equal(vuoto.azioni_recenti, ''); assert.equal(vuoto.data_call, '02/12/2026'); assert.equal(vuoto.impegni_scorsa_call, '');
  const tante = Array.from({ length: 8 }, (_, i) => ({ tipo_azione: 'Contatto', modalita: 'Messaggio', esito: null, completata: false, inizio: `2026-11-2${i}T10:00:00Z` }));
  assert.equal(L.datiPrompt({ ...base, azioni: tante }).azioni_recenti.split('; ').length, 5);
  assert.ok(L.datiPrompt({ ...base, azioni: tante }).azioni_recenti.startsWith('27/11 · Contatto (Messaggio) · senza esito'));
  // la data è quella di Roma: le 23:30 UTC del 30/11 sono già il 01/12
  assert.equal(L.datiPrompt({ ...base, azioni: [{ tipo_azione: 'Follow-up', completata: true, inizio: '2026-11-30T23:30:00Z' }] }).data_call, '01/12/2026');
});

prova('{{data_ingresso}} e {{sponsor}} dalla Mappa Amway', () => {
  const d = L.datiPrompt(base);
  assert.equal(d.data_ingresso, '20/09/2026'); assert.equal(d.sponsor, 'Marco Finto'); assert.equal(d.nome, 'Persona Finta');
  const senza = L.datiPrompt({ ...base, partner: null, sponsor: '' });
  assert.equal(senza.data_ingresso, ''); assert.equal(senza.sponsor, '');
});

const mig = leggi('supabase/migrations/20261202170000_prompt_templates.sql');
prova('La migrazione: tabella nuova, RLS, lettura per chi è entrato, scrittura solo Admin, niente anon', () => {
  assert.match(mig, /create table if not exists public\.prompt_templates/);
  assert.match(mig, /enable row level security/);
  assert.match(mig, /for select to authenticated using \(public\.utente_corrente\(\) is not null\)/);
  assert.match(mig, /for all to authenticated using \(public\.is_admin\(\)\) with check \(public\.is_admin\(\)\)/);
  assert.match(mig, /revoke all on public\.prompt_templates from public, anon/);
  const codice = mig.split('\n').filter(r => !r.startsWith('--')).join('\n');   // senza i commenti (che dicono come tornare indietro)
  assert.doesNotMatch(codice, /drop |alter table public\.(?!prompt_templates)/i);
});

prova('I 4 prompt: ogni segnaposto lo riempie datiPrompt, e con i dati finti restano solo le parti da scrivere a mano', () => {
  const codici = [...mig.matchAll(/^\('([a-z0-9_]+)', '([^']+)', 'Partner', (\d+), \$t\$([\s\S]*?)\$t\$\)/gm)];
  assert.deepEqual(codici.map(m => m[1]), ['agenda_1a1', 'feedback', 'piano_30_60_90', 'follow_up']);
  const d = L.datiPrompt(base);
  for (const [, , , , testo] of codici) {
    for (const [, k] of testo.matchAll(/\{\{([a-z_]+)\}\}/g)) assert.ok(k in d, 'segnaposto senza dato: ' + k);
    const fuori = L.compilaPrompt(testo, d);
    assert.doesNotMatch(fuori, /\{\{/);
  }
  const p1 = L.compilaPrompt(codici[0][4], d);
  assert.match(p1, /Partner: Persona Finta — livello\/ruolo: Bonus 12% \(novembre 2026\) · 450 VPP \(ottobre 2026\)/);   // testi di prima; i nuovi nella prova 237
  assert.equal((p1.match(/\[DA COMPILARE\]/g) || []).length, 1);   // solo «Sfide attuali»
});

const pag = leggi('pagina-lista.js');
prova('La riga «Prompt» sotto «Avvio» nelle schede Partner, per tutte e due (niente controllo Admin sulla riga)', () => {
  assert.match(pag, /<span id="avvio-posto"><\/span><span id="prompt-posto"><\/span>/);
  assert.match(pag, /mostraAvvio\(c\);\n  mostraPrompt\(c\);/);
  const corpo = pag.slice(pag.indexOf('function mostraPrompt('), pag.indexOf('// I dati del partner per i segnaposto'));
  assert.doesNotMatch(corpo, /eAdmin/);
  assert.equal(L.statoPrompt({ categoria: 'Partner' }, '2026-12-02'), 'partner');   // dalla nota 229 la riga vale anche per i Prospect: per i Partner sempre
  assert.match(pag, /LS\.promptDati = null;/);   // una scheda nuova rilegge i dati
  assert.match(pag, /const daCopiare = RISPOSTE_CLAUDE \? MB21Lista\.testoDaCopiare\(scritto, plat, ultima, traccia\) : MB21Lista\.conPlat\(scritto, plat, traccia\);/);   // dalla 246 con la traccia scelta   // dalla 236 con «non noto»   // dalla nota 232 con il materiale N21, dalla 235 con l'ultima risposta
  assert.match(pag, /copiaTesto\(daCopiare, 'Prompt copiato: incollalo in Claude', daCopiare === t\.value && !t\.hidden \? t : null,/);   // dalla 239 il riquadro può essere nascosto
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
