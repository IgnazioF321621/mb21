// Prova della nota Pagine 238 (Ignazio 06/12/2026, «ok riga»): la riga «Prompt» della scheda, una funzione sola, anche nel foglio dell'impegno
// in Agenda e nella pagina della persona aperta da Oggi. Uso: node tools/banco/prova_prompt_238.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const pag = leggi('pagina-lista.js'), ag = leggi('pagina-agenda.js'), ds = leggi('pagina-dashboard.js'), og = leggi('pagina-oggi.js'), html = leggi('index.html');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

prova('Una funzione sola: la scheda usa rigaPromptIn con gli id di sempre (#prompt-posto, #prompt-riga, #prompt-incolla)', () => {
  assert.match(pag, /function mostraPrompt\(c\) \{ rigaPromptIn\(document\.getElementById\('prompt-posto'\), c, true\); \}/);
  assert.match(pag, /const id = k => \(scheda \? ` id="\$\{k\}"` : ''\);/);
  assert.match(pag, /<button class="app-riga"\$\{id\('prompt-riga'\)\} data-pr="apri">/);
  assert.match(pag, /<button class="app-riga"\$\{id\('prompt-incolla'\)\} data-pr="incolla">/);
  assert.match(pag, /qui\.querySelector\('\[data-pr="apri"\]'\)\.onclick = \(\) => foglioPrompt\(c\);/);
  assert.equal((pag.match(/<div>Prompt<small>/g) || []).length, 1);   // il markup della riga sta in un posto solo
  assert.match(pag, /<span id="avvio-posto"><\/span><span id="prompt-posto"><\/span>/);   // la scheda: il posto di sempre
});

prova('mettiRigaPrompt: niente riga né lettura per gli Archiviati (dalla nota 249 le altre categorie hanno «Riprendere la relazione»); la riga della Lista dalla memoria, se no una riga letta', () => {
  const f = pag.slice(pag.indexOf('async function rigaPerPrompt('), pag.indexOf('function aggiornaRighePrompt('));   // nota 257: la lettura della riga in rigaPerPrompt, condivisa con foglioPromptDi
  assert.match(f, /if \(!posto \|\| !contattoId \|\| categoria === 'Archiviato'\) return;/);
  assert.match(f, /LS\.righe\.find\(x => x\.id === contattoId\)/);
  assert.match(f, /from\('contatti_lista'\)\.select\(COLONNE_LISTA\)\.eq\('id', contattoId\)\.maybeSingle\(\)/);
  assert.match(f, /Date\.now\(\) - RIGA_PROMPT\.il < 60000/);
  assert.match(f, /rigaPromptIn\(posto, c, false\);/);
});

prova('Dopo «Copia» e dopo «Salva nella scheda» la riga si aggiorna anche nel foglio dell\'impegno e nella pagina della persona', () => {
  assert.match(pag, /if \(RISPOSTE_CLAUDE\) aggiornaRighePrompt\(c\);/);
  assert.match(pag, /dimenticaCopiato\(\);\n    LS\.risposte = null;\n    aggiornaRighePrompt\(c\);/);
  assert.match(pag, /document\.querySelectorAll\('\[data-prompt-posto\]'\)\.forEach\(p => \{ if \(p\.dataset\.promptPosto === c\.id\) rigaPromptIn\(p, c, false\); \}\);/);
});

prova('Il foglio dell\'impegno (Agenda): il posto sotto data e ora, solo con una persona; riempito con la categoria dell\'impegno', () => {
  assert.match(ag, /<p>\$\{esc\(dataLunga\(giorno\)\)\} · \$\{esc\(A\.orario\(e\)\)\} · \$\{escIcone\(r\.sotto\)\}<\/p>\n      \$\{e\.contatto_id \? `<div class="posto-prompt" data-prompt-posto="\$\{esc\(e\.contatto_id\)\}"><\/div>` : ''\}\n      \$\{extraEvento\(e\)\}/);
  assert.match(ag, /mettiRigaPrompt\(velo\.querySelector\('\[data-prompt-posto\]'\), e\.contatto_id, cat\)/);
});

prova('La pagina della persona da Oggi: il posto sotto la riga del motivo, solo dove c\'è una persona', () => {
  assert.match(ds, /\(chiContatto \? `<div class="posto-prompt" data-prompt-posto="\$\{esc\(chiContatto\)\}"><\/div>` : ''\)/);
  assert.match(ds, /mettiRigaPrompt\(app\.querySelector\('\[data-prompt-posto\]'\), chiContatto,/);
  assert.match(html, /\.posto-prompt:not\(:empty\) \{ margin-bottom: 12px; \}/);
});

prova('La pagina della persona da Oggi nella veste v5 (disegnaPersonaV5, quella del telefono): il posto in cima, con la categoria', () => {
  assert.match(og, /<div class="c5-corpo lv-scheda">\$\{chiContatto \? `<div class="posto-prompt" data-prompt-posto="\$\{esc\(chiContatto\)\}"><\/div>` : ''\}\$\{corpo\}/);
  assert.match(og, /mettiRigaPrompt\(app\.querySelector\('\[data-prompt-posto\]'\), chiContatto, cat\);/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
