// Prova della nota Pagine 235 (Ignazio 05/12/2026, «ok» alla proposta): «Incolla la risposta di Claude». La risposta si salva in claude_risposte,
// torna nella scheda come card in «Azioni» e il prompt dopo la usa (solo la riga «In breve»). Dati finti. Uso: node tools/banco/prova_prompt_235.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

prova('«In breve»: la riga dell\'ultimo «In breve:» anche in grassetto o in un elenco; senza, le prime 300 lettere tagliate a una parola', () => {
  assert.equal(L.inBreve('Tre strade.\n1) un saluto\nIn breve: un saluto a gennaio, senza proposte.'), 'un saluto a gennaio, senza proposte.');
  assert.equal(L.inBreve('Testo\n**In breve:** prima i prodotti.'), 'prima i prodotti.');
  assert.equal(L.inBreve('Testo\n- *In breve*: con calma.'), 'con calma.');
  assert.equal(L.inBreve('in breve: uno\naltro\nIN BREVE: due'), 'due');   // l'ultima
  assert.equal(L.inBreve('Risposta corta senza riga finale.'), 'Risposta corta senza riga finale.');
  const lunga = L.inBreve(('parola ').repeat(100));
  assert.ok(lunga.length <= 301 && lunga.endsWith('…') && !/ …$/.test(lunga), lunga);
  assert.equal(L.inBreve(''), '');
});

prova('Il testo copiato: prompt, ultima risposta (data di Roma e prompt), materiale N21, in fondo la richiesta di «In breve:»', () => {
  const ultima = { testo: 'Ti propongo…\nIn breve: ripartire con un saluto a gennaio.', creata_il: '2026-12-04T23:30:00Z', prompt_titolo: 'Riprendere un no' };
  const plat = [{ tipo: 'traccia', oratore: 'Oratore Finto', titolo: 'Traccia finta', bsm: 'Lista e Contatti', plat: 'Punti: punto finto' }];
  const t = L.testoDaCopiare('Prompt finto', plat, ultima);
  const parti = t.split('\n\n');
  assert.equal(parti[0], 'Prompt finto');
  assert.equal(parti[1], 'Ultima risposta di Claude su questa persona (05/12/2026, «Riprendere un no»): ripartire con un saluto a gennaio.');
  assert.ok(t.includes(L.bloccoPlat(plat)) && t.indexOf(L.bloccoPlat(plat)) > t.indexOf('Ultima risposta'));
  assert.ok(t.endsWith('\n\n' + L.RICHIESTA_IN_BREVE));
  // senza risposta e senza materiale: il prompt e la richiesta, niente righe vuote
  assert.equal(L.testoDaCopiare('Prompt finto', [], null), 'Prompt finto\n\n' + L.REGOLE_RISPOSTA + '\n\n' + L.RICHIESTA_IN_BREVE);
  assert.equal(L.MAX_RISPOSTA, 8000);
});

prova('La migrazione: solo la tabella nuova, RLS come coach_note più il controllo della persona, GRANT senza anon, comando per toglierla', () => {
  const m = leggi('supabase/migrations/20261205100200_claude_risposte.sql');
  const codice = m.split('\n').filter(r => !r.startsWith('--')).join('\n');
  assert.match(codice, /create table public\.claude_risposte \(/);
  assert.match(codice, /check \(char_length\(btrim\(testo\)\) between 1 and 8000\)/);
  assert.match(codice, /alter table public\.claude_risposte enable row level security;/);
  assert.match(codice, /using \(user_id = public\.utente_corrente\(\) or public\.is_admin\(\)\)/);
  assert.match(codice, /k\.id = contatto_id and k\.user_id = claude_risposte\.user_id/);
  assert.match(codice, /grant select, insert, update, delete on public\.claude_risposte to authenticated, service_role;/);
  assert.doesNotMatch(codice, /\banon\b|\b(alter table public\.(?!claude_risposte)|drop|update public|delete from|insert into)\b/i);
  assert.match(m, /--   drop table if exists public\.claude_risposte;/);
});

prova('Nella scheda: interruttore, riga «Incolla» dopo «Copia», foglio con «Incolla» e riserva, card in «Azioni» con «Leggi tutto» ed «Elimina»', () => {
  const pag = leggi('pagina-lista.js');
  assert.match(pag, /^const RISPOSTE_CLAUDE = true;$/m);
  assert.match(pag, /if \(RISPOSTE_CLAUDE\) ricordaCopiato\(c, traccia \? \{ \.\.\.scelta\.voce, titolo: /);   // dalla 246 il titolo ricorda la traccia scelta
  assert.match(pag, /Incolla la risposta di Claude<small>/);
  assert.match(pag, /navigator\.clipboard\.readText\(\)/);
  assert.match(pag, /supa\.from\('claude_risposte'\)\s*\.insert\(\{ user_id: c\.user_id, contatto_id: c\.id, prompt_codice: cp\.codice, prompt_titolo: cp\.titolo, testo \}\)/);
  assert.match(pag, /select\('id, prompt_codice, prompt_titolo, testo, creata_il'\)\.eq\('contatto_id', c\.id\)/);
  assert.match(pag, /✦ Claude · \$\{esc\(r\.prompt_titolo\)\}/);
  assert.match(pag, /chiediConferma\('Eliminare questa risposta di Claude\?', 'Non si può tornare indietro\.', 'Elimina', true\)/);
  assert.match(pag, /LS\.promptDati = null; LS\.risposte = null;/);   // una scheda nuova rilegge
  // con l'interruttore spento: niente lettura, niente riga, testo copiato come prima
  assert.match(pag, /async function leggiRisposte\(c, tutto\) \{\n  if \(!RISPOSTE_CLAUDE\) return \[\];/);
  assert.match(pag, /function copiatoDi\(c\) \{\n  if \(!RISPOSTE_CLAUDE\) return null;/);
  // non tocca Agenda e Oggi
  for (const f of ['index.html', 'agenda.js']) if (fs.existsSync(path.join(__dirname, '../..', f))) assert.doesNotMatch(leggi(f), /claude_risposte/);
});

prova('Le card stanno tra le azioni al loro posto per data (stesso ordine delle note del coach)', () => {
  const az = [{ inizio: '2026-12-06T10:00:00Z', id: 'a2' }, { inizio: '2026-12-01T10:00:00Z', id: 'a1' }];
  const voci = L.azioniENote(az, [{ claude: { id: 'r1' }, scritta_il: '2026-12-05T09:00:00Z' }]);
  assert.deepEqual(voci.map(v => v.azione ? v.azione.id : v.nota.claude.id), ['a2', 'r1', 'a1']);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
