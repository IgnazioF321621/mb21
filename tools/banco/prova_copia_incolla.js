// Ignazio 26/12/2026 («miglioro il copia e incolla», specifica «Coach Contatti»): i dati e le regole che arrivano a Claude. Dati finti.
// Uso: node tools/banco/prova_copia_incolla.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js'), leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prova = (nome, fn) => { try { fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } };
const oggi = '2026-12-26', adesso = '2026-12-26T20:00:00Z';
const az = (g, esito) => ({ tipo_azione: 'Contatto', modalita: 'Telefonata', esito, completata: true, inizio: g + 'T10:00:00Z' });
const contatto = { nome: 'Prospect Finta', categoria: 'Prospect', sesso: 'F', note: 'nota finta', compleanno: '1980-01-05',
  quello_che_so: { relazione: 'conoscente', lavoro: 'si', personalita: ['flemmatico'], delicato: true, delicato_nota: 'motivo finto' } };

prova('Anche nei prompt Prospect: connessione, parlare di lavoro e momento delicato, senza il motivo', () => {
  const d = L.datiPromptProspect({ contatto, azioni: [], oggi, adesso });
  assert.match(d.note, /Connessione con me: Conoscente/); assert.match(d.note, /Parlare di lavoro: sì/); assert.match(d.note, /nota finta/);
  assert.match(d.note, /Momento delicato: niente lavoro e tono delicato/); assert.doesNotMatch(d.note, /motivo finto/);
  assert.match(L.datiRelazione({ contatto, azioni: [], oggi, adesso }).note_persona, /motivo finto/);   // «Riprendere la relazione» come prima
  assert.equal(L.datiPromptProspect({ contatto: { nome: 'X', note: 'solo nota' }, azioni: [], oggi, adesso }).note, 'solo nota');
});
prova('Compleanno vicino: i giorni li conta l\'app, anche a cavallo dell\'anno e senza anno di nascita', () => {
  assert.match(L.datiPromptProspect({ contatto, azioni: [], oggi, adesso }).note, /Compleanno: 05\/01\/1980 \(tra 10 giorni\)/);
  assert.equal(L.giorniAlCompleanno('1604-12-26', oggi), 0); assert.equal(L.giorniAlCompleanno('1980-12-25', oggi), 364); assert.equal(L.giorniAlCompleanno(null, oggi), null);
  assert.doesNotMatch(L.datiPromptProspect({ contatto: { ...contatto, compleanno: '1980-06-05' }, azioni: [], oggi, adesso }).note, /tra \d+ giorni/);
});
prova('I tentativi di fila senza risposta: da 2 in su, e solo gli ultimi', () => {
  const t = a => L.datiPromptProspect({ contatto, azioni: a, oggi, adesso }).com_e_andata;
  assert.match(t([az('2026-12-20', 'No Risposta'), az('2026-12-10', 'Telefono spento'), az('2026-12-01', 'Richiamare')]), /ultimi 2 tentativi senza risposta/);
  assert.doesNotMatch(t([az('2026-12-20', 'No Risposta'), az('2026-12-10', 'Richiamare'), az('2026-12-01', 'No Risposta')]), /tentativi/);
  assert.doesNotMatch(t([az('2026-12-20', 'Richiamare'), az('2026-12-10', 'No Risposta'), az('2026-12-01', 'No Risposta')]), /tentativi/);
});
prova('Le regole entrano una volta sola, prima della richiesta di «In breve»', () => {
  const t = L.testoDaCopiare('Prompt', [], null);
  assert.equal(t.split(L.REGOLE_RISPOSTA).length, 2); assert.ok(t.indexOf(L.REGOLE_RISPOSTA) < t.indexOf(L.RICHIESTA_IN_BREVE));
});
prova('Il giro: copia dentro il tocco, poi Claude senza dati nell\'indirizzo, poi il foglio che aspetta; il prompt non si salva come risposta', () => {
  const p = leggi('pagina-lista.js');
  assert.match(p, /const CLAUDE_NUOVA = 'https:\/\/claude\.ai\/new';/); assert.doesNotMatch(p, /claude\.ai\/new\?/);
  assert.match(p, /if \(copiaSubito\(testo\)\) \{ apriClaude\(\); copiato\(\); return aspetta\(\); \}/);
  assert.equal(p.split('testo.includes(MB21Lista.RICHIESTA_IN_BREVE)').length, 3);
  assert.match(p, /id="ri-testo"[^>]* hidden>/); assert.match(p, /addEventListener\('paste', incollato\)/); assert.match(p, /removeEventListener\('paste', incollato\)/);   // un punto solo dove incollare
});
prova('La migrazione: solo 3 update dei prompt Prospect', () => {
  const m = leggi('supabase/migrations/20261226214908_prompt_attivita_e_ultimo_messaggio.sql').split('\n').filter(r => !r.startsWith('--')).join('\n');
  assert.equal((m.match(/^update public\.prompt_templates/gm) || []).length, 3); assert.doesNotMatch(m, /\b(create|alter|drop|grant|insert|delete)\b/i);
});
prova('La risposta da leggere: «In breve» in cima, titoli e grassetti, niente codice di fuori', () => {
  const h = L.rispostaHtml('# Apertura\n**Ciao** <img src=x onerror=1>\n- *uno*\n---\n**In breve:** chiedi come sta.');
  assert.ok(h.startsWith('<p class="ri-breve"><b>In breve</b>chiedi come sta.</p><h4>Apertura</h4>')); assert.equal(h.split('chiedi come sta').length, 2);
  assert.match(h, /<p><b>Ciao<\/b> &lt;img/); assert.match(h, /<p class="ri-voce"><i>uno<\/i><\/p>/); assert.doesNotMatch(h, /<img|---/);
});
prova('Da Oggi: «Prepara» apre il prompt del momento senza elenco; dopo la copia diventa «Risposta di Claude»', () => {
  const r = leggi('pagina-rotta.js'), p = leggi('pagina-lista.js');
  assert.match(r, /prepara: !altro && !ST\.offline && r\.contatto_id/); assert.match(r, /'Risposta di Claude' : 'Prepara'/);
  assert.match(p, /if \(cp\) return foglioIncolla\(c, cp\);/); assert.match(p, /foglioPrompt\(c, c\.categoria !== 'Partner'\)/);
});
console.log(`${ok} prove superate`);
