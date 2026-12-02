// Prova della nota Pagine 231 (Ignazio 02/12/2026: «Al momento solo A e, dopo, se funziona, togliamo anche dalla mia parte»): solo per l'Admin,
// in fondo a ogni prompt, staccata da una riga vuota, la riga che chiede a Claude di cercare le note [IF] in Evernote. Dati finti. Uso: node tools/banco/prova_prompt_231.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prova = (nome, fn) => { try { fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } };

prova('La riga: taccuino «N21 - BSM Audio», solo note [IF], oratore e titolo, «se non trovi niente, dillo»', () => {
  assert.match(L.RIGA_EVERNOTE, /^Prima di rispondere, cerca nel mio Evernote, taccuino «N21 - BSM Audio», solo le note con \[IF\] nel titolo utili a questo caso\./);
  assert.match(L.RIGA_EVERNOTE, /\(oratore e titolo\)/);
  assert.match(L.RIGA_EVERNOTE, /Se non trovi niente di utile, dillo\.$/);
  assert.doesNotMatch(L.RIGA_EVERNOTE, /\{\{/);
});

prova('Admin: il prompt compilato, una riga vuota, la riga Evernote; partner: il prompt come prima', () => {
  const t = L.compilaPrompt('Persona: {{nome}}\nCosa voglio: [DA COMPILARE]', { nome: 'Persona Finta' });
  assert.equal(L.conEvernote(t, true), t + '\n\n' + L.RIGA_EVERNOTE);
  assert.equal(L.conEvernote(t, false), t);
  assert.equal(L.conEvernote(t, undefined), t);
});

prova('Nella scheda: foglioPrompt la aggiunge con eAdmin(), per tutti i prompt', () => {
  const pag = leggi('pagina-lista.js');
  assert.match(pag, /const testo = MB21Lista\.conEvernote\(MB21Lista\.compilaPrompt\(scelta\.voce\.testo, dati\), eAdmin\(\)\);/);
  assert.equal((pag.match(/MB21Lista\.compilaPrompt\(/g) || []).length, 1);   // un posto solo compila i prompt: la riga vale per tutti
});

console.log(`${ok} prove superate`);
