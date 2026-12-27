// Prova della nota Pagine 239 (Ignazio 06/12/2026, «si» al disegno a tendina): le parti [DA COMPILARE] dei prompt diventano scelte a tendina,
// con le voci in `prompt_voci` (migrazione 20261206182800). Aggiunge e toglie solo l'Admin (anche nel database); la partner segnala la voce che manca.
// Dati finti. Uso: node tools/banco/prova_prompt_239.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);
const mig = leggi('supabase/migrations/20261206182800_prompt_voci.sql');
const pag = leggi('pagina-lista.js');
// i testi dei prompt come sono nel database (le migrazioni 236 e 237), presi dalle righe che hanno [DA COMPILARE]
const RIPRESA = "Oggi è il {{oggi}}.\nPersona: {{nome}} — {{profilo}}\nL'ultima cosa che so di {{lui_lei}}: [DA COMPILARE]\nEvento a cui potrei invitarl{{o_a}}: [DA COMPILARE]\nObiettivo: invitarl{{o_a}}.";

prova('campiPrompt: ogni [DA COMPILARE] scritto nel prompt è un campo, col nome della riga prima dei due punti', () => {
  const { marcato, campi } = L.campiPrompt(RIPRESA);
  assert.deepEqual(campi, [{ n: 0, campo: "L'ultima cosa che so di {{lui_lei}}" }, { n: 1, campo: 'Evento a cui potrei invitarl{{o_a}}' }]);
  assert.doesNotMatch(marcato, /\[DA COMPILARE\]/);
  assert.deepEqual(L.campiPrompt('Strumenti che userà: MB21 e [DA COMPILARE]').campi, [{ n: 0, campo: 'Strumenti che userà' }]);
  assert.deepEqual(L.campiPrompt('Note: [DA INCOLLARE]\nNiente qui').campi, []);
});

prova('Un dato che manca resta [DA COMPILARE] e non si confonde con i campi; i campi prendono le scelte, separate da virgola', () => {
  const { marcato } = L.campiPrompt(RIPRESA);
  const compilato = L.compilaPrompt(marcato, { oggi: '06/12/2026', nome: 'Persona Finta', lui_lei: 'lei', o_a: 'a' });   // {{profilo}} manca
  const fuori = L.riempiPrompt(compilato, [L.valoreCampo(['Ha cambiato lavoro', 'Si è trasferita'], ' Ha ripreso a correre '), '']);
  assert.match(fuori, /Persona: Persona Finta — \[DA COMPILARE\]/);
  assert.match(fuori, /L'ultima cosa che so di lei: Ha cambiato lavoro, Si è trasferita, Ha ripreso a correre/);
  assert.match(fuori, /Evento a cui potrei invitarla: \[DA COMPILARE\]/);
  assert.match(L.nonNoto(fuori), /Evento a cui potrei invitarla: non noto/);
});

prova('vociCampo: nell\'ordine, senza le tolte, con lei/lui; {{evento_agenda}} = il prossimo evento, o la voce non c\'è', () => {
  const righe = [
    { id: 'a', codice: 'ripresa_no', campo: "L'ultima cosa che so di {{lui_lei}}", testo: 'Si è sposat{{o_a}}', ordine: 20 },
    { id: 'b', codice: 'ripresa_no', campo: "L'ultima cosa che so di {{lui_lei}}", testo: 'Ha cambiato lavoro', ordine: 10 },
    { id: 'c', codice: 'ripresa_no', campo: "L'ultima cosa che so di {{lui_lei}}", testo: 'Tolta', ordine: 5, tolta_il: '2026-12-06T18:00:00Z' },
    { id: 'd', codice: 'ripresa_no', campo: 'Evento a cui potrei invitarl{{o_a}}', testo: '{{evento_agenda}}', ordine: 10 },
    { id: 'e', codice: 'ripresa_no', campo: 'Evento a cui potrei invitarl{{o_a}}', testo: 'Serata prodotti', ordine: 20 },
  ];
  assert.deepEqual(L.vociCampo(righe, 'ripresa_no', "L'ultima cosa che so di {{lui_lei}}", { o_a: 'a' }).map(v => v.testo), ['Ha cambiato lavoro', 'Si è sposata']);
  assert.deepEqual(L.vociCampo(righe, 'ripresa_no', "L'ultima cosa che so di {{lui_lei}}", { o_a: 'o/a' }).map(v => v.testo), ['Ha cambiato lavoro', 'Si è sposato/a']);
  assert.deepEqual(L.vociCampo(righe, 'ripresa_no', 'Evento a cui potrei invitarl{{o_a}}', {}, 'Serata Finta del 15/12').map(v => v.testo), ['Serata Finta del 15/12', 'Serata prodotti']);
  assert.deepEqual(L.vociCampo(righe, 'ripresa_no', 'Evento a cui potrei invitarl{{o_a}}', {}, '').map(v => v.testo), ['Serata prodotti']);
});

prova('eventoAgenda: il primo SdS/OPEN da adesso in poi, col suo nome o «SdS/OPEN»; niente se non c\'è', () => {
  const spazi = [{ tipo: 'SdS/OPEN', nome: 'Passata', inizio: '2026-12-01T19:30:00Z' }, { tipo: 'Team', nome: 'Team', inizio: '2026-12-08T19:30:00Z' },
    { tipo: 'SdS/OPEN', nome: 'Serata Finta', inizio: '2026-12-20T19:30:00Z' }, { tipo: 'SdS/OPEN', nome: null, inizio: '2026-12-15T19:30:00Z' }];
  assert.equal(L.eventoAgenda(spazi, '2026-12-06T10:00:00Z'), 'SdS/OPEN del 15/12');
  assert.equal(L.eventoAgenda(spazi.slice(0, 3), '2026-12-06T10:00:00Z'), 'Serata Finta del 20/12');
  assert.equal(L.eventoAgenda([], '2026-12-06T10:00:00Z'), '');
});

prova('La migrazione: tabella nuova con RLS; scrivono solo gli Admin (anche nel database), nessuna cancellazione, niente anon', () => {
  assert.match(mig, /create table public\.prompt_voci/);
  assert.match(mig, /enable row level security/);
  assert.match(mig, /for select to authenticated using \(public\.utente_corrente\(\) is not null\)/);
  assert.match(mig, /for insert to authenticated with check \(public\.is_admin\(\)\)/);
  assert.match(mig, /for update to authenticated using \(public\.is_admin\(\)\) with check \(public\.is_admin\(\)\)/);
  assert.doesNotMatch(mig, /for delete|for all/);
  assert.match(mig, /revoke all on public\.prompt_voci from public, anon;/);
  assert.match(mig, /grant select, insert, update on public\.prompt_voci to authenticated;/);
  const codice = mig.split('\n').filter(r => !r.startsWith('--')).join('\n');
  assert.doesNotMatch(codice, /drop |alter table public\.(?!prompt_voci)|prompt_templates set|segnalazioni/i);
});

prova('Le voci di base: 38, e ogni campo è un campo vero del suo prompt (testi delle migrazioni dei prompt)', () => {
  const righe = [...mig.matchAll(/\('([a-z_0-9]+)', '((?:[^']|'')+)', '((?:[^']|'')+)', (\d+)\)/g)].map(m => ({ codice: m[1], campo: m[2].replace(/''/g, "'") }));
  assert.equal(righe.length, 38);
  const testi = fs.readdirSync(path.join(__dirname, '../../supabase/migrations')).filter(f => /_prompt_/.test(f) && !/prompt_voci/.test(f))
    .map(f => leggi('supabase/migrations/' + f)).join('\n');
  for (const r of righe) assert.ok(testi.includes(r.campo + ': ') || testi.includes(r.campo.replace(/'/g, "''") + ': '), 'campo che non c\'è: ' + r.campo);
  assert.ok(!righe.some(r => r.campo.startsWith('Il suo obiettivo')));   // l'obiettivo del 30-60-90 si scrive (parole sue)
});

prova('Il foglio: tendina5Html; «Tienilo come voce» e la ✕ solo per l\'Admin; la partner segnala in `segnalazioni`; «per tutti e due»', () => {
  const corpo = pag.slice(pag.indexOf('function campiAScelta('), pag.indexOf('\n}\n', pag.indexOf('function campiAScelta(')));
  assert.match(corpo, /tendina5Html\(/);
  assert.match(corpo, /admin \? `<button class="link pr-azione" data-pr-tieni=.*Tienilo come voce.*: `<button class="link pr-azione" data-pr-segnala=.*Segnala che manca/);
  assert.match(corpo, /admin && v\.id \? `<i class="voce-via"/);
  assert.match(corpo, /supa\.from\('segnalazioni'\)\.insert\(riga\)/);
  assert.match(corpo, /motivo: 'idea'/);
  assert.match(corpo, /update\(\{ tolta_il: new Date\(\)\.toISOString\(\) \}\)/);
  assert.doesNotMatch(corpo, /\.delete\(\)/);
  assert.match(corpo, /per tutti e due/); assert.doesNotMatch(corpo, /tutte e due/);
  // senza campi e senza informazioni da chiedere (follow_up): il riquadro visibile, niente scelte
  assert.match(pag, /aScelte = !!pv \|\| righeManca\.length > 0;/);
  assert.match(pag, /<textarea class="pr-testo" id="pr-testo" rows="14"\$\{aScelte \? ' hidden' : ''\}>/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
