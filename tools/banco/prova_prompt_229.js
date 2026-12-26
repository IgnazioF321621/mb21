// Prova della nota Pagine 229 (Ignazio 02/12/2026): i prompt delle schede Prospect — «Il primo contatto» per chi non è mai stato contattato,
// «Riprendere un no» e «Perché ha detto no» dopo No Interesse, Rimandato, No BuonFine o «Non ora» — e la protezione per tornare indietro
// (migrazione 20261202183000_prompt_prospect.sql). I 4 prompt Partner della nota 228 non cambiano. Dati finti. Uso: node tools/banco/prova_prompt_229.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);
const oggi = '2026-12-02', adesso = '2026-12-02T15:00:00Z';

prova('Quando compare la riga: mai contattato · no · «Non ora» · in corso · Partner · altre categorie', () => {
  const P = x => ({ categoria: 'Prospect', ...x });
  assert.equal(L.statoPrompt(P({}), oggi), 'mai');
  for (const e of ['No Interesse', 'Rimandato', 'No BuonFine']) assert.equal(L.statoPrompt(P({ ultimo_tipo: 'Contatto', ultima_il: '2026-11-01T10:00:00Z', ultima_fase: e }), oggi), 'no');
  assert.equal(L.statoPrompt(P({ ultimo_tipo: 'Contatto', ultima_il: '2026-11-01T10:00:00Z', ultima_fase: 'Richiamare', rientro_il: '2026-12-20' }), oggi), 'no');   // «Non ora»
  assert.equal(L.statoPrompt(P({ rientro_il: '2026-12-20' }), oggi), 'no');   // «Non ora» anche senza azioni
  assert.equal(L.statoPrompt(P({ ultimo_tipo: 'Contatto', ultima_il: '2026-11-01T10:00:00Z', ultima_fase: 'Richiamare', rientro_il: '2026-12-01' }), oggi), 'corso');   // rientro passato: in corso (dalla nota 230 «Prepara la telefonata»)
  assert.equal(L.statoPrompt(P({ ultimo_tipo: 'Piano Marketing', ultima_il: '2026-12-05T10:00:00Z', ultima_fase: null }), oggi), 'corso');   // appuntamento in programma
  assert.equal(L.statoPrompt(P({ ultimo_tipo: 'Contatto', ultima_il: '2026-11-01T10:00:00Z', ultima_fase: 'PM Fissato' }), oggi), 'corso');
  assert.equal(L.statoPrompt({ categoria: 'Partner' }, oggi), 'partner');
  // dalla nota 249 le altre categorie hanno «Riprendere la relazione» (stato 'altri'); solo gli Archiviati restano senza riga
  for (const cat of ['Cliente', 'Ex Partner/Cliente', 'Unlinked', null]) assert.equal(L.statoPrompt({ categoria: cat }, oggi), 'altri');
  assert.equal(L.statoPrompt({ categoria: 'Archiviato' }, oggi), null);
});

const voci = [
  { codice: 'agenda_1a1', categoria: 'Partner' }, { codice: 'feedback', categoria: 'Partner' }, { codice: 'piano_30_60_90', categoria: 'Partner' }, { codice: 'follow_up', categoria: 'Partner' },
  { codice: 'ripresa_no', categoria: 'Prospect' }, { codice: 'perche_no', categoria: 'Prospect' }, { codice: 'primo_contatto', categoria: 'Prospect' },
];
prova('Quali prompt per ogni stato; spenti (non letti) = niente riga', () => {
  assert.deepEqual(L.vociPrompt(voci, 'partner').map(v => v.codice), ['agenda_1a1', 'feedback', 'piano_30_60_90', 'follow_up']);
  assert.deepEqual(L.vociPrompt(voci, 'mai').map(v => v.codice), ['primo_contatto']);
  assert.deepEqual(L.vociPrompt(voci, 'no').map(v => v.codice), ['ripresa_no', 'perche_no']);
  assert.deepEqual(L.vociPrompt(voci, null), []);
  // con prompt_spegni('Prospect') l'app legge solo i 4 Partner (attivo = true): le schede Prospect tornano senza riga
  const soloPartner = voci.filter(v => v.categoria === 'Partner');
  assert.deepEqual(L.vociPrompt(soloPartner, 'no'), []); assert.deepEqual(L.vociPrompt(soloPartner, 'mai'), []);
  assert.equal(L.vociPrompt(soloPartner, 'partner').length, 4);
});

const contatto = { nome: 'Persona Finta', categoria: 'Prospect', professione: 'Insegnante', fascia_eta: '31-40', lavoro: 'Dipendente', citta: 'Città Finta',
  area: 'eSpring', referral_di: 'Marco Finto', note: 'ama la montagna #famiglia', rientro_il: null };
const azioni = [
  { tipo_azione: 'Contatto', modalita: 'Messaggio', esito: null, completata: false, inizio: '2026-12-10T09:00:00Z' },   // futura: non conta
  { tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'No Interesse', completata: true, inizio: '2026-11-25T18:00:00Z', note: 'ha detto che non ha tempo',
    riflessione: [{ chiave: 'motivo', risposta: 'poco tempo con il lavoro nuovo' }] },
  { tipo_azione: 'Piano Marketing', modalita: 'PM 1a1', esito: 'Rimandato', completata: true, inizio: '2026-11-10T19:00:00Z',
    punti: [{ t: 'parlare dei prodotti' }], riflessione: [{ chiave: 'migliorare', risposta: 'ascoltare di più' }] },
  { tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'PM Fissato', completata: true, inizio: '2026-11-01T10:00:00Z' },
];

prova('I dati del no: esito e data, quante volte, storia, note, ultimo incontro, motivo', () => {
  const d = L.datiPromptProspect({ contatto, azioni, oggi, adesso });
  assert.equal(d.nome, 'Persona Finta');
  assert.equal(d.profilo, 'Insegnante, 31-40 anni, Dipendente, Città Finta');
  assert.equal(d.interesse, 'Prodotti · eSpring');
  assert.equal(d.esito, 'No Interesse'); assert.equal(d.data_esito, '25/11/2026');
  assert.equal(d.contatti_fatti, '3');
  assert.equal(d.storia, '25/11 · Contatto (Telefonata) · No Interesse; 10/11 · Piano Marketing (PM 1a1) · Rimandato; 01/11 · Contatto (Telefonata) · PM Fissato');
  assert.equal(d.note, 'ama la montagna #famiglia — ultima azione: ha detto che non ha tempo');
  assert.equal(d.ultimo_incontro, 'Piano Marketing (PM 1a1) del 10/11/2026, esito Rimandato — punti da trattare: parlare dei prodotti — feedback: ascoltare di più');
  assert.equal(d.motivo_no, 'poco tempo con il lavoro nuovo');
  assert.equal(d.conosciuto_tramite, 'Marco Finto');
});

prova('«Non ora»: l\'esito lo dice con la data di rientro; senza azioni contatti_fatti è 0', () => {
  const d = L.datiPromptProspect({ contatto: { ...contatto, rientro_il: '2026-12-20' }, azioni, oggi, adesso });
  assert.equal(d.esito, 'No Interesse · «Non ora», da ricontattare dal 20/12/2026');
  const solo = L.datiPromptProspect({ contatto: { ...contatto, rientro_il: '2026-12-20' }, azioni: [], oggi, adesso });
  assert.equal(solo.esito, '«Non ora», da ricontattare dal 20/12/2026'); assert.equal(solo.contatti_fatti, '0');
  assert.equal(solo.data_esito, ''); assert.equal(solo.storia, ''); assert.equal(solo.ultimo_incontro, ''); assert.equal(solo.motivo_no, '');
  // nota 234: la riga «Com'è andata» intera, in ordine: esito e data · quante volte · «Non ora» (prima le due date erano di fila e «1 volte»)
  assert.equal(d.com_e_andata, 'No Interesse il 25/11/2026 · contattato/a 3 volte · «Non ora», da ricontattare dal 20/12/2026');
  assert.equal(solo.com_e_andata, '«Non ora», da ricontattare dal 20/12/2026');
  const una = L.datiPromptProspect({ contatto: { ...contatto, rientro_il: '2027-01-15' }, azioni: [azioni[1]], oggi, adesso });
  assert.equal(una.com_e_andata, 'No Interesse il 25/11/2026 · contattato/a 1 volta · «Non ora», da ricontattare dal 15/01/2027');   // nota 236: senza sesso «contattato/a»
  assert.equal(L.datiPromptProspect({ contatto: { nome: 'X' }, azioni: [], oggi, adesso }).com_e_andata, '');   // niente: resta [DA COMPILARE]
});

prova('Mai contattato: profilo, interesse, come lo conosciamo e note; il resto [DA COMPILARE]', () => {
  const d = L.datiPromptProspect({ contatto: { nome: 'Marco Finto', categoria: 'Prospect', citta: 'Città Finta', referral_di: '' }, azioni: [], oggi, adesso });
  assert.equal(d.profilo, 'Città Finta'); assert.equal(d.interesse, ''); assert.equal(d.conosciuto_tramite, ''); assert.equal(d.note, '');
  const t = L.compilaPrompt('Come la conosciamo: {{conosciuto_tramite}} · {{profilo}}', d);
  assert.equal(t, 'Come la conosciamo: [DA COMPILARE] · Città Finta');
});

const mig = leggi('supabase/migrations/20261202183000_prompt_prospect.sql');
const codice = mig.split('\n').filter(r => !r.startsWith('--')).join('\n');
prova('La migrazione: 3 prompt Prospect, ogni segnaposto ha il suo dato', () => {
  const p = [...mig.matchAll(/^\('([a-z_]+)', '([^']+)', 'Prospect', (\d+), \$t\$([\s\S]*?)\$t\$\)/gm)];
  assert.deepEqual(p.map(m => m[1]), ['ripresa_no', 'perche_no', 'primo_contatto']);
  assert.deepEqual([...L.PROMPT_STATO.mai, ...L.PROMPT_STATO.no].sort(), p.map(m => m[1]).sort());   // (P8 della nota 230 sta nella sua migrazione)
  const d = L.datiPromptProspect({ contatto, azioni, oggi, adesso });
  for (const [, , , , testo] of p) {
    for (const [, k] of testo.matchAll(/\{\{([a-z_]+)\}\}/g)) assert.ok(k in d, 'segnaposto senza dato: ' + k);
    assert.doesNotMatch(L.compilaPrompt(testo, d), /\{\{/);
  }
  assert.doesNotMatch(codice, /'Partner'/);   // i 4 prompt Partner non si toccano
  assert.match(codice, /on conflict \(codice\) do nothing/);
});

prova('La protezione: storia, trigger, i tre gesti per l\'Admin e la Regia, niente anon', () => {
  assert.match(codice, /create table if not exists public\.prompt_templates_storia/);
  assert.match(codice, /alter table public\.prompt_templates_storia enable row level security/);
  assert.match(codice, /for select to authenticated using \(public\.is_admin\(\)\)/);
  assert.match(codice, /create trigger prompt_templates_storia_trg before update or delete on public\.prompt_templates/);
  assert.match(codice, /p_sessione <> 'authenticator'/);
  assert.doesNotMatch(codice, /current_user/);
  for (const f of ['prompt_spegni(text)', 'prompt_accendi(text)', 'prompt_ripristina(text)']) {
    assert.ok(codice.includes(`revoke execute on function public.${f} from public, anon;`), f);
    assert.ok(codice.includes(`grant execute on function public.${f} to authenticated, service_role;`), f);
  }
  assert.equal((codice.match(/if not public\.prompt_chi_puo\(\) then raise exception/g) || []).length, 3);
  assert.match(codice, /revoke execute on function public\.prompt_chi_puo\(name\) from public, anon, authenticated;/);
  assert.match(mig, /-- Per togliere del tutto la nota 229/);
});

const pag = leggi('pagina-lista.js');
prova('Nella scheda: il posto della riga anche per i Prospect; un prompt solo si apre senza elenco', () => {
  assert.match(pag, /c\.categoria !== 'Partner' && c\.categoria !== 'Archiviato' \? '<span id="prompt-posto"><\/span>' : ''/);   // nota 249: ogni categoria tranne gli Archiviati
  assert.match(pag, /<span id="avvio-posto"><\/span><span id="prompt-posto"><\/span>/);   // Partner: come nella 228
  assert.match(pag, /MB21Lista\.vociPrompt\(await leggiPrompt\(\), statoPromptDi\(c\)\)/);
  assert.match(pag, /voci\.length === 1 \|\| \(subito && voci\.length\) \? \{ voce: voci\[0\] \}/);
  assert.match(pag, /select\('codice, titolo, categoria, testo, ordine'\)\.eq\('attivo', true\)/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
