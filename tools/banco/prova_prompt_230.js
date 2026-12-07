// Prova della nota Pagine 230 (Ignazio 02/12/2026: «come se fosse un primo contatto, però aggiungendo il quarto prompt: "Prepara la telefonata"»):
// sui Prospect in corso (già contattati, senza un no, non in «Non ora») la riga «Prompt» mostra «Prepara la telefonata» e poi «Il primo contatto»;
// {{prossimo_contatto}} = la prossima azione in programma. Mai contattato, no e Partner come prima. Dati finti. Uso: node tools/banco/prova_prompt_230.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);
const oggi = '2026-12-02', adesso = '2026-12-02T15:00:00Z';

prova('Il Prospect con «Richiamare» e una telefonata in programma è «in corso»: P8 e poi P7', () => {
  const c = { categoria: 'Prospect', ultimo_tipo: 'Contatto', ultima_il: '2026-12-02T17:00:00Z', ultima_fase: null };   // la telefonata di oggi, ancora senza esito
  assert.equal(L.statoPrompt(c, oggi), 'corso');
  assert.equal(L.statoPrompt({ ...c, ultima_fase: 'Richiamare', ultima_il: '2026-11-28T10:00:00Z' }, oggi), 'corso');
  assert.deepEqual(L.PROMPT_STATO.corso, ['prepara_telefonata', 'primo_contatto']);
  const voci = [{ codice: 'primo_contatto', categoria: 'Prospect', ordine: 130 }, { codice: 'prepara_telefonata', categoria: 'Prospect', ordine: 125 },
    { codice: 'ripresa_no', categoria: 'Prospect', ordine: 110 }, { codice: 'agenda_1a1', categoria: 'Partner', ordine: 10 }];
  const ordinate = voci.slice().sort((a, b) => a.ordine - b.ordine);   // come leggiPrompt
  assert.deepEqual(L.vociPrompt(ordinate, 'corso').map(v => v.codice), ['prepara_telefonata', 'primo_contatto']);
  // gli altri casi non cambiano
  assert.equal(L.statoPrompt({ categoria: 'Prospect' }, oggi), 'mai');
  assert.equal(L.statoPrompt({ ...c, ultima_fase: 'No Interesse' }, oggi), 'no');
  assert.equal(L.statoPrompt({ categoria: 'Partner' }, oggi), 'partner');
  assert.equal(L.statoPrompt({ categoria: 'Cliente', ultima_fase: 'Richiamare' }, oggi), 'altri');   // nota 249: «Riprendere la relazione»
});

const contatto = { nome: 'Prospect Finto', categoria: 'Prospect', professione: 'Insegnante', citta: 'Città Finta', area: 'Attività', note: 'ama la montagna' };
const azioni = [
  { tipo_azione: 'Contatto', modalita: 'Telefonata', esito: null, completata: false, senza_ora: false, inizio: '2026-12-02T17:00:00Z' },   // oggi alle 18:00 di Roma
  { tipo_azione: 'Contatto', modalita: 'Messaggio', esito: null, completata: false, inizio: '2026-12-09T09:00:00Z' },
  { tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'Richiamare', completata: true, inizio: '2026-11-28T10:00:00Z', note: 'richiamare dopo il lavoro' },
  { tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'No Risposta', completata: true, inizio: '2026-11-20T10:00:00Z' },
];

prova('I dati di P8: ultimo esito qualunque con la data, prossimo contatto in programma, storia e note', () => {
  const d = L.datiPromptProspect({ contatto, azioni, oggi, adesso });
  assert.equal(d.esito, 'Richiamare'); assert.equal(d.data_esito, '28/11/2026');
  assert.equal(d.prossimo_contatto, '02/12/2026 alle 18:00 · Telefonata');
  assert.equal(d.contatti_fatti, '2');
  assert.equal(d.storia, '28/11 · Contatto (Telefonata) · Richiamare; 20/11 · Contatto (Telefonata) · No Risposta');
  assert.equal(d.note, 'ama la montagna — ultima azione: richiamare dopo il lavoro');
  // una telefonata di oggi già passata ma non fatta è ancora «in programma»; senza orario lo dice
  const tardi = L.datiPromptProspect({ contatto, azioni: [{ tipo_azione: 'Contatto', modalita: 'Telefonata', completata: false, senza_ora: true, inizio: '2026-12-02T08:00:00Z' }], oggi, adesso });
  assert.equal(tardi.prossimo_contatto, '02/12/2026 (senza orario) · Telefonata');
  assert.equal(L.datiPromptProspect({ contatto, azioni: azioni.slice(2), oggi, adesso }).prossimo_contatto, '');
  // nel no (nota 229) l'esito resta il no
  const no = L.datiPromptProspect({ contatto, azioni: [{ tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'No Interesse', completata: true, inizio: '2026-11-25T18:00:00Z' }], oggi, adesso });
  assert.equal(no.esito, 'No Interesse');
});

const mig = leggi('supabase/migrations/20261202190000_prompt_prepara_telefonata.sql');
prova('La migrazione: solo l\'insert di P8 (Prospect, ordine 125, on conflict do nothing); ogni segnaposto ha il suo dato', () => {
  const codice = mig.split('\n').filter(r => !r.startsWith('--')).join('\n');
  assert.doesNotMatch(codice, /\b(create|alter|drop|grant|revoke|update|delete)\b/i);
  assert.match(codice, /on conflict \(codice\) do nothing;/);
  const p = [...mig.matchAll(/^\('([a-z_]+)', '([^']+)', 'Prospect', (\d+), \$t\$([\s\S]*?)\$t\$\)/gm)];
  assert.deepEqual(p.map(m => [m[1], m[2], m[3]]), [['prepara_telefonata', 'Prepara la telefonata', '125']]);
  const d = L.datiPromptProspect({ contatto, azioni, oggi, adesso });
  for (const [, k] of p[0][4].matchAll(/\{\{([a-z_]+)\}\}/g)) assert.ok(k in d, 'segnaposto senza dato: ' + k);
  const t = L.compilaPrompt(p[0][4], d);
  assert.doesNotMatch(t, /\{\{/);
  assert.match(t, /Ultimo esito: Richiamare il 28\/11\/2026, contattato 2 volte/);
  assert.match(t, /Prossimo contatto in programma: 02\/12\/2026 alle 18:00 · Telefonata/);
});

const mig234 = leggi('supabase/migrations/20261203170000_prompt_com_e_andata.sql');
prova('Nota 234: solo update sui 4 prompt Prospect; esito in ordine e al singolare, «Cosa ho proposto», prima il telefono, mai «WhatsApp»', () => {
  const codice = mig234.split('\n').filter(r => !r.startsWith('--')).join('\n');
  assert.doesNotMatch(codice, /\b(create|alter|drop|grant|revoke|insert|delete)\b/i);
  assert.equal((codice.match(/^update public\.prompt_templates$/gm) || []).length, 7);
  // ogni replace con i suoi codici; lo applico ai testi delle migrazioni di prima (deve trovare la frase) e compilo con i dati finti
  const rep = [...codice.matchAll(/replace\(testo, '((?:[^']|'')*)', '((?:[^']|'')*)'\)\s*\n\s*where codice (?:= '([a-z_]+)'|in \(([^)]*)\));/g)]
    .map(m => ({ a: m[1].replace(/''/g, "'"), b: m[2].replace(/''/g, "'"), codici: m[3] ? [m[3]] : m[4].match(/[a-z_]+/g) }));
  assert.equal(rep.length, 7);
  const m229 = leggi('supabase/migrations/20261202183000_prompt_prospect.sql');
  const base = { prepara_telefonata: [...mig.matchAll(/\$t\$([\s\S]*?)\$t\$/g)][0][1] };
  for (const c of ['ripresa_no', 'perche_no', 'primo_contatto']) base[c] = m229.match(new RegExp("\\('" + c + "'[\\s\\S]*?\\$t\\$([\\s\\S]*?)\\$t\\$"))[1];
  const t = {};
  for (const [c, testo] of Object.entries(base)) t[c] = rep.filter(r => r.codici.includes(c)).reduce((x, r) => { assert.ok(x.includes(r.a), c + ': manca «' + r.a + '»'); return x.replace(r.a, r.b); }, testo);
  const d = L.datiPromptProspect({ contatto: { ...contatto, rientro_il: '2027-01-15' }, azioni: azioni.slice(2, 3), oggi, adesso });
  const riga = 'Richiamare il 28/11/2026 · contattato/a 1 volta · «Non ora», da ricontattare dal 15/01/2027\n';
  assert.ok(L.compilaPrompt(t.prepara_telefonata, d).includes('\nUltimo esito: ' + riga));
  assert.ok(L.compilaPrompt(t.ripresa_no, d).includes("\nCom'è andata: " + riga));
  assert.ok(L.compilaPrompt(t.perche_no, d).includes('\nEsito: ' + riga));
  for (const c of ['ripresa_no', 'perche_no', 'prepara_telefonata']) assert.ok(t[c].includes('\nCosa ho proposto: {{interesse}}\n'), c);
  assert.ok(t.ripresa_no.includes("Per ognuno scrivi: 1) l'apertura per telefono, 2-3 frasi naturali che prima chiedono di lui; 2) se non risponde, il messaggio: breve (massimo 3 frasi)"));
  assert.ok(t.prepara_telefonata.includes('4) se non risponde, il messaggio: breve (massimo 3 frasi)'));
  assert.ok(t.primo_contatto.includes('2) se non risponde, il primo messaggio, breve (massimo 3 frasi)'));
  assert.doesNotMatch(Object.values(t).join('\n'), /contattato \{\{contatti_fatti\}\} volte|\{\{esito\}\} il \{\{data_esito\}\}|whatsapp|interesse mostrato/i);
});

prova('Nella scheda: il sottotitolo della riga per chi è in corso e il «senza orario» letto', () => {
  const pag = leggi('pagina-lista.js');
  assert.match(pag, /stato === 'corso' \? 'Per la prossima chiamata: da copiare in Claude, già con i suoi dati'/);
  assert.match(pag, /select\('tipo_azione, modalita, esito, inizio, completata, senza_ora, note, punti, riflessione'\)/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
