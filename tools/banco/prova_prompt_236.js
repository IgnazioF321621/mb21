// Prova della nota Pagine 236 (Ignazio 05/12/2026, «si» alla proposta): «Riprendere un no» a percorso, materiale scelto per uso (con «evita»),
// «Oggi è il …», lei/lui dal campo Sesso, «non noto» al posto delle parti lasciate vuote. Dati finti. Uso: node tools/banco/prova_prompt_236.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);
const oggi = '2026-12-05', adesso = '2026-12-05T10:00:00Z';
const contatto = { nome: 'Prospect Finta', categoria: 'Prospect', professione: 'Insegnante', fascia_eta: '31-40', lavoro: 'Dipendente', citta: 'Città Finta', area: 'Prodotti' };
const azioni = [{ tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'No Interesse', completata: true, inizio: '2026-11-25T18:00:00Z' },
  { tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'No Risposta', completata: true, inizio: '2026-11-20T18:00:00Z' }];

prova('Oggi e genere: donna, uomo e sesso vuoto (profilo, lui_lei, o_a, «contattata/o»)', () => {
  const f = L.datiPromptProspect({ contatto: { ...contatto, sesso: 'F' }, azioni, oggi, adesso });
  assert.equal(f.oggi, '05/12/2026');
  assert.equal(f.profilo, 'donna, Insegnante, 31-40 anni, Dipendente, Città Finta');
  assert.equal(f.lui_lei, 'lei'); assert.equal(f.o_a, 'a');
  assert.equal(f.com_e_andata, 'No Interesse il 25/11/2026 · contattata 2 volte');
  const m = L.datiPromptProspect({ contatto: { ...contatto, sesso: 'M' }, azioni, oggi, adesso });
  assert.equal(m.profilo, 'uomo, Insegnante, 31-40 anni, Dipendente, Città Finta');
  assert.equal(m.lui_lei, 'lui'); assert.equal(m.o_a, 'o'); assert.match(m.com_e_andata, /contattato 2 volte/);
  const v = L.datiPromptProspect({ contatto, azioni, oggi, adesso });
  assert.equal(v.profilo, 'Insegnante, 31-40 anni, Dipendente, Città Finta');
  assert.equal(v.lui_lei, 'lui o lei'); assert.equal(v.o_a, 'o/a'); assert.match(v.com_e_andata, /contattato\/a 2 volte/);
});

prova('«non noto»: ogni [DA COMPILARE] lasciato vuoto, le [DA INCOLLARE …] restano', () => {
  assert.equal(L.nonNoto('A: [DA COMPILARE]\nB: [DA COMPILARE]\nC: [DA INCOLLARE qui la chat]'), 'A: non noto\nB: non noto\nC: [DA INCOLLARE qui la chat]');
  assert.equal(L.nonNoto('scritto a mano'), 'scritto a mano');
});

prova('Il materiale per uso: nei prompt Prospect via le righe su Paure e Sponsorizzare; ripresa_no cerca Invito, Contatti, Relazioni', () => {
  assert.deepEqual(L.EVITA_PROSPECT, ['Paure', 'Sponsorizzare']);
  for (const k of ['ripresa_no', 'prepara_telefonata', 'primo_contatto', 'perche_no']) assert.deepEqual(L.TEMI_PROMPT[k].evita, L.EVITA_PROSPECT, k);
  assert.deepEqual(L.TEMI_PROMPT.ripresa_no.temi, ['Invito', 'Contatti', 'Relazioni']);
  for (const k of ['agenda_1a1', 'feedback', 'piano_30_60_90', 'follow_up']) assert.equal(L.TEMI_PROMPT[k].evita, undefined, k);   // i Partner dopo (nota 236 punto 4)
  const righe = [
    { id: 'paure', tipo: 'traccia', oratore: 'Oratore Uno', titolo: 'Superare i no', temi: ['Paure', 'Invito', 'Contatti', 'Relazioni'], bsm: 'Azione', plat: 'x', aggiornata_il: '2026-12-01' },
    { id: 'spons', tipo: 'traccia', oratore: 'Oratore Due', titolo: 'Il gruppo', temi: ['Sponsorizzare', 'Contatti', 'Invito'], bsm: 'Lista e Contatti', plat: 'x', aggiornata_il: '2026-12-01' },
    { id: 'interesse', tipo: 'libro', oratore: 'Autore Finto', titolo: 'Libro finto', capitolo: '5', temi: ['Relazioni', 'Invito', 'Contatti'], plat: 'x', aggiornata_il: '2026-11-01' },
    { id: 'ascolto', tipo: 'traccia', oratore: 'Oratore Tre', titolo: 'Connettersi', temi: ['Relazioni', 'Contatti'], bsm: 'Persone · 66 min', plat: 'x', aggiornata_il: '2026-11-01' },
  ];
  assert.deepEqual(L.scegliPlat(righe, 'ripresa_no', true).map(r => r.id), ['interesse', 'ascolto']);
  assert.ok(L.scegliPlat(righe, 'agenda_1a1', false).map(r => r.id).includes('paure'));   // nei prompt Partner niente «evita»: la riga resta
});

const mig = leggi('supabase/migrations/20261205103400_prompt_prospect_percorso.sql');
prova('La migrazione: solo 4 update sui prompt Prospect; ripresa_no compilato (donna, una parte scritta e una vuota) è in ordine e senza buchi', () => {
  const codice = mig.split('\n').filter(r => !r.startsWith('--')).join('\n');
  assert.doesNotMatch(codice, /\b(create|alter|drop|grant|revoke|insert|delete)\b/i);
  assert.equal((codice.match(/^update public\.prompt_templates set testo = /gm) || []).length, 4);
  assert.deepEqual([...codice.matchAll(/where codice = '([a-z_]+)'/g)].map(m => m[1]), ['ripresa_no', 'prepara_telefonata', 'perche_no', 'primo_contatto']);
  const testo = codice.match(/set testo = \$t\$([\s\S]*?)\$t\$/)[1];
  const d = L.datiPromptProspect({ contatto: { ...contatto, sesso: 'F', rientro_il: '2027-01-15' }, azioni, oggi, adesso });
  for (const [, k] of testo.matchAll(/\{\{([a-z_]+)\}\}/g)) assert.ok(k in d, 'segnaposto senza dato: ' + k);
  let t = L.compilaPrompt(testo, d).replace("L'ultima cosa che so di lei: " + L.DA_COMPILARE, "L'ultima cosa che so di lei: ha cambiato scuola");   // scritta nel foglio; l'evento no
  assert.match(t, /\nNote: \[DA COMPILARE\]\n/);   // anche un dato che manca (qui le note) arriva come «non noto»
  t = L.nonNoto(t);
  assert.ok(t.startsWith('Oggi è il 05/12/2026.\nSei un leader di N21 che mi aiuta a ricontattare'));
  assert.match(t, /\nPersona: Prospect Finta — donna, Insegnante/);
  assert.match(t, /\nCom'è andata: No Interesse il 25\/11\/2026 · contattata 2 volte · «Non ora», da ricontattare dal 15\/01\/2027\n/);
  assert.match(t, /\nL'ultima cosa che so di lei: ha cambiato scuola\nEvento a cui potrei invitarla: non noto\n/);
  assert.match(t, /1\) la telefonata in 4 passi: a\) .*b\) 2 domande .*c\) se c'è, l'invito.*d\) se non c'è, una chiusura gentile/);
  assert.match(t, /\nNote: non noto\nMotivo del no, se lo sappiamo: non noto\n/);
  assert.match(t, /\n2\) se non risponde, il messaggio: al massimo 3 frasi/);
  assert.match(t, /\n3\) i segnali di apertura e di chiusura da riconoscere mentre parlo con lei\./);
  assert.doesNotMatch(t, /\{\{|\[DA |WhatsApp|Cosa è cambiato/);
  // gli altri tre: la data in testa e lei/lui, con il controllo finale
  assert.match(codice, /'Oggi è il \{\{oggi\}\}\.' \|\| E'\\n' \|\|/);
  assert.match(codice, /raise exception 'Nota 236: i prompt non sono come atteso'/);
});

prova('Nella scheda: il sesso letto con il lavoro, «non noto» al Copia, la riga d\'aiuto', () => {
  const pag = leggi('pagina-lista.js');
  assert.match(pag, /supa\.from\('contatti'\)\.select\('lavoro, sesso, compleanno, quello_che_so'\)/);   // nota 253
  assert.match(pag, /sesso: sch\.data \? sch\.data\.sesso : null/);
  assert.match(pag, /const scritto = MB21Lista\.nonNoto\(t\.value\);/);
  assert.match(pag, /se \$\{vuoti === 1 \? 'la lasci' : 'le lasci'\}, a Claude arriva «non noto»\./);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
